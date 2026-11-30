import glob
import os
import re
import threading
import time
import uuid
from urllib.parse import urlparse

import yt_dlp
from flask import Flask, abort, jsonify, render_template, request, send_file
from werkzeug.utils import secure_filename

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DOWNLOAD_DIR = os.path.join(BASE_DIR, "downloads")
BASE_URL = "https://downloader-vidio.onrender.com"
os.makedirs(DOWNLOAD_DIR, exist_ok=True)

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1024 * 1024

TASKS = {}
INFO_CACHE = {}
LOCK = threading.Lock()
SLOTS = threading.Semaphore(2)
MAX_AGE = 3 * 3600

FORMAT_VALUE_RE = re.compile(r"^[A-Za-z0-9_+.]{1,80}$")
YOUTUBE_COOKIE_PATH = os.environ.get("YOUTUBE_COOKIES", "/etc/secrets/youtube-cookies.txt")
YT_EXTRACTOR_ARGS = {
    "youtube": {"player_client": ["tv", "web_embedded"], "player_skip": ["webpage"]}
}


def yt_cookie_opts():
    if os.path.isfile(YOUTUBE_COOKIE_PATH):
        return {"cookiefile": YOUTUBE_COOKIE_PATH}
    return {}


def normalize_url(raw):
    url = (raw or "").strip()
    if not url:
        return None, "Link belum diisi."
    if len(url) > 2048:
        return None, "Link terlalu panjang."
    if "://" not in url:
        url = "https://" + url
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return None, "Link harus berupa alamat http atau https."
    return url, None


def friendly_error(exc):
    text = str(exc)
    low = text.lower()
    if "unsupported url" in low or "no video" in low:
        return "Link ini belum didukung atau bukan halaman video."
    if "not a bot" in low or "po token" in low or "sabr" in low:
        return "YouTube sedang meminta verifikasi bot dari server. Coba lagi nanti atau pakai video dari platform lain."
    if "private" in low or "sign in" in low or "login" in low:
        return "Video ini private atau butuh login. Coba video yang bisa diakses publik."
    if "not found" in low or "404" in low or "unavailable" in low or "removed" in low:
        return "Video tidak ditemukan. Cek lagi linknya."
    if "geo" in low:
        return "Video ini dibatasi wilayah (geo-block)."
    if "timeout" in low or "timed out" in low:
        return "Koneksi ke situs sumber timeout. Coba sekali lagi."
    return text[:240] or "Ada masalah saat memproses link."


def cleanup():
    now = time.time()
    for name in os.listdir(DOWNLOAD_DIR):
        path = os.path.join(DOWNLOAD_DIR, name)
        try:
            if os.path.isfile(path) and now - os.path.getmtime(path) > MAX_AGE:
                os.remove(path)
        except OSError:
            pass
    with LOCK:
        for key in [k for k, v in TASKS.items() if now - v.get("created", now) > MAX_AGE]:
            TASKS.pop(key, None)
        for key in [k for k, v in INFO_CACHE.items() if now - v.get("created", now) > MAX_AGE]:
            INFO_CACHE.pop(key, None)


def better_quality(candidate, current):
    if current is None:
        return True
    if candidate["ext"] == "mp4" and current["ext"] != "mp4":
        return True
    if current["ext"] == "mp4" and candidate["ext"] != "mp4":
        return False
    return candidate["bitrate"] > current["bitrate"]


def build_formats(info):
    raw = [f for f in (info.get("formats") or []) if f.get("url") and f.get("format_id")]
    progressive = {}
    video_only = {}
    audio = []

    for f in raw:
        height = f.get("height")
        vcodec = f.get("vcodec") or "none"
        acodec = f.get("acodec") or "none"
        ext = (f.get("ext") or "").lower()
        bitrate = f.get("tbr") or f.get("bitrate") or 0
        fid = str(f.get("format_id"))

        if vcodec != "none" and acodec != "none" and height:
            item = {"bitrate": bitrate, "value": fid, "height": height, "ext": ext}
            if better_quality(item, progressive.get(height)):
                progressive[height] = item
        elif vcodec != "none" and acodec == "none" and height and ext in ("mp4", "webm"):
            item = {"bitrate": bitrate, "value": fid, "height": height, "ext": ext}
            if better_quality(item, video_only.get(height)):
                video_only[height] = item
        elif vcodec == "none" and acodec != "none":
            audio.append({"value": fid, "ext": ext, "bitrate": bitrate})

    best_audio = max(audio, key=lambda a: a["bitrate"], default=None)
    m4a_audio = max((a for a in audio if a["ext"] == "m4a"),
                    key=lambda a: a["bitrate"], default=None)

    options = [{
        "value": "best",
        "label": "Kualitas terbaik",
        "detail": "Otomatis · video + audio",
        "group": "video",
        "tag": "PILIHAN",
    }]

    for height, item in sorted(progressive.items(), reverse=True):
        if item["ext"] not in ("mp4", "webm"):
            continue
        options.append({
            "value": item["value"],
            "label": f"{item['ext'].upper()} {height}p",
            "detail": "Video + audio · langsung",
            "group": "video",
            "tag": "HD" if height >= 720 else "",
        })

    if best_audio:
        for height, item in sorted(video_only.items(), reverse=True):
            if not 720 <= height <= 1080:
                continue
            options.append({
                "value": f"{item['value']}+{best_audio['value']}",
                "label": f"MP4 {height}p HD",
                "detail": "Video + audio · digabung",
                "group": "video",
                "tag": "HD",
            })

    options.append({
        "value": "mp3",
        "label": "MP3 192 kbps",
        "detail": "Audio saja · dikonversi",
        "group": "audio",
        "tag": "",
    })
    if m4a_audio:
        options.append({
            "value": "m4a",
            "label": "M4A original",
            "detail": "Audio asli · tanpa konversi",
            "group": "audio",
            "tag": "",
        })

    result = []
    seen = set()
    for option in options:
        if option["value"] in seen:
            continue
        seen.add(option["value"])
        result.append(option)
    return result[:12]


def progress_hook(task_id, data):
    with LOCK:
        task = TASKS.get(task_id)
        if not task:
            return
        if task.get("cancel"):
            raise yt_dlp.DownloadError("Unduhan dibatalkan.")
        if data.get("status") == "downloading":
            total = data.get("total_bytes") or data.get("total_bytes_estimate") or 0
            done = data.get("downloaded_bytes") or 0
            task["percent"] = round(done / total * 100, 1) if total else 0
            task["downloaded"] = done
            task["total"] = total
            task["speed"] = data.get("speed") or 0
            task["eta"] = data.get("eta")
        elif data.get("status") == "finished":
            task["percent"] = 99
            task["phase"] = "Memproses file..."


def run_download(task_id, url, choice):
    with SLOTS:
        with LOCK:
            task = TASKS.get(task_id)
            if not task:
                return
            task["status"] = "downloading"
            task["phase"] = "Menghubungi sumber..."

        prefix = os.path.join(DOWNLOAD_DIR, task_id)
        opts = {
            "outtmpl": prefix + ".%(ext)s",
            "noplaylist": True,
            "quiet": True,
            "no_warnings": True,
            "noprogress": True,
            "socket_timeout": 30,
            "retries": 2,
            "merge_output_format": "mp4",
            "extractor_args": YT_EXTRACTOR_ARGS,
            **yt_cookie_opts(),
            "progress_hooks": [lambda d: progress_hook(task_id, d)],
        }

        if choice == "best":
            opts["format"] = "bestvideo[height<=1080]+bestaudio/best"
        elif choice == "mp3":
            opts["format"] = "bestaudio/best"
            opts["postprocessors"] = [{
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": "192",
            }]
        elif choice == "m4a":
            opts["format"] = "bestaudio[ext=m4a]/bestaudio/best"
        else:
            opts["format"] = choice

        try:
            with yt_dlp.YoutubeDL(opts) as ydl:
                info = ydl.extract_info(url, download=True)

            candidates = [
                p for p in glob.glob(prefix + ".*")
                if not p.endswith((".part", ".ytdl", ".temp", ".frag"))
            ]
            if not candidates:
                raise RuntimeError("File hasil unduhan tidak ditemukan.")
            path = max(candidates, key=os.path.getsize)

            title = info.get("title") or "video"
            ext = os.path.splitext(path)[1].lstrip(".").lower() or "mp4"
            safe = secure_filename(title)[:80] or "video"
            filename = f"{safe}.{ext}"

            with LOCK:
                task.update({
                    "status": "done",
                    "percent": 100,
                    "phase": "Selesai",
                    "path": path,
                    "filename": filename,
                    "size": os.path.getsize(path),
                })
        except Exception as exc:
            with LOCK:
                task.update({
                    "status": "error",
                    "phase": "Gagal",
                    "error": friendly_error(exc),
                })


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/robots.txt")
def robots_txt():
    body = (
        "User-agent: *\n"
        "Allow: /\n"
        f"Sitemap: {BASE_URL}/sitemap.xml\n"
    )
    return body, 200, {"Content-Type": "text/plain; charset=utf-8"}


@app.get("/sitemap.xml")
def sitemap_xml():
    body = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"  <url><loc>{BASE_URL}/</loc></url>\n"
        "</urlset>\n"
    )
    return body, 200, {"Content-Type": "application/xml; charset=utf-8"}


@app.get("/googlef9f3b82d29a00625.html")
def google_verification():
    return send_file(
        os.path.join(BASE_DIR, "googlef9f3b82d29a00625.html"),
        mimetype="text/html",
    )


@app.post("/api/info")
def api_info():
    url, err = normalize_url((request.get_json(silent=True) or {}).get("url"))
    if err:
        return jsonify(error=err), 400

    try:
        opts = {
            "quiet": True,
            "no_warnings": True,
            "skip_download": True,
            "noplaylist": True,
            "socket_timeout": 20,
            "retries": 1,
            "extractor_args": YT_EXTRACTOR_ARGS,
            **yt_cookie_opts(),
        }
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=False)
        formats = build_formats(info)
        with LOCK:
            INFO_CACHE[url] = {
                "created": time.time(),
                "values": {f["value"] for f in formats},
            }
            if len(INFO_CACHE) > 40:
                oldest = sorted(INFO_CACHE, key=lambda k: INFO_CACHE[k]["created"])[0]
                INFO_CACHE.pop(oldest, None)

        return jsonify({
            "title": info.get("title") or "Tanpa judul",
            "thumbnail": info.get("thumbnail"),
            "duration": info.get("duration"),
            "uploader": info.get("uploader") or info.get("channel") or "",
            "platform": info.get("extractor_key") or info.get("extractor") or "Web",
            "formats": formats,
        })
    except Exception as exc:
        return jsonify(error=friendly_error(exc)), 400


@app.post("/api/download")
def api_download():
    data = request.get_json(silent=True) or {}
    url, err = normalize_url(data.get("url"))
    if err:
        return jsonify(error=err), 400
    choice = str(data.get("format") or "")
    if not FORMAT_VALUE_RE.match(choice):
        return jsonify(error="Format tidak valid."), 400

    with LOCK:
        cached = INFO_CACHE.get(url)
        if not cached or choice not in cached["values"]:
            return jsonify(error="Silakan cek videonya dulu sebelum memilih format."), 400
        task_id = uuid.uuid4().hex
        TASKS[task_id] = {
            "created": time.time(),
            "status": "queued",
            "percent": 0,
            "phase": "Menunggu antrean...",
            "cancel": False,
        }

    threading.Thread(target=run_download, args=(task_id, url, choice), daemon=True).start()
    return jsonify(task_id=task_id)


@app.get("/api/status/<task_id>")
def api_status(task_id):
    with LOCK:
        task = TASKS.get(task_id)
        if not task:
            abort(404)
        snapshot = dict(task)
    return jsonify(snapshot)


@app.post("/api/cancel/<task_id>")
def api_cancel(task_id):
    with LOCK:
        task = TASKS.get(task_id)
        if not task:
            abort(404)
        if task["status"] in ("done", "error"):
            return jsonify(ok=False)
        task["cancel"] = True
    return jsonify(ok=True)


@app.get("/api/file/<task_id>")
def api_file(task_id):
    with LOCK:
        task = TASKS.get(task_id)
        if not task or task.get("status") != "done":
            abort(404)
        path = task.get("path")
        filename = task.get("filename") or "video.mp4"
    if not path or not os.path.isfile(path):
        abort(404)
    return send_file(path, as_attachment=True, download_name=filename)


cleanup()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, threaded=True, debug=False)
