import { spawn } from "node:child_process";
import { CONFIG } from "./config.js";

function runYtDlp(args, { timeout = CONFIG.analyzeTimeout, maxBuffer = 12 * 1024 * 1024 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(CONFIG.ytDlpBin, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let done = false;

    const timer = setTimeout(() => {
      if (!done) {
        child.kill("SIGKILL");
        reject(new Error("Proses yt-dlp timeout. Coba lagi nanti."));
      }
    }, timeout);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
      if (stdout.length > maxBuffer) child.kill("SIGKILL");
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      if (stderr.length > maxBuffer) child.kill("SIGKILL");
    });
    child.on("error", (error) => {
      done = true;
      clearTimeout(timer);
      reject(new Error(`yt-dlp tidak dapat dijalankan: ${error.message}`));
    });
    child.on("close", (code) => {
      done = true;
      clearTimeout(timer);
      if (code === 0) resolve({ stdout, stderr, code });
      else reject(new Error(stderr.trim() || `yt-dlp keluar dengan kode ${code}.`));
    });
  });
}

export async function ytDlpVersion() {
  const { stdout } = await runYtDlp(["--version"], { timeout: 15000 });
  return stdout.trim();
}

export function friendlyError(error) {
  const text = typeof error?.message === "string" ? error.message : String(error || "");
  const low = text.toLowerCase();
  if (low.includes("not a bot") || low.includes("po token") || low.includes("sabr")) {
    return "Sumber sedang meminta verifikasi bot dari server. Coba lagi nanti atau pakai video lain.";
  }
  if (low.includes("private") || low.includes("sign in") || low.includes("login")) {
    return "Video ini private atau membutuhkan akses login. Gunakan konten yang boleh diakses publik.";
  }
  if (low.includes("unsupported url") || low.includes("no video")) {
    return "Link ini belum didukung atau bukan halaman video.";
  }
  if (low.includes("not found") || low.includes("404") || low.includes("unavailable") || low.includes("removed")) {
    return "Video tidak ditemukan. Periksa kembali linknya.";
  }
  if (low.includes("geo")) return "Video dibatasi wilayah (geo-block).";
  if (low.includes("timeout") || low.includes("timed out")) {
    return "Koneksi ke sumber video timeout. Coba sekali lagi.";
  }
  return text.slice(0, 240) || "Ada kesalahan saat memproses video.";
}

function usableFormats(info) {
  return (info.formats || []).filter(
    (format) =>
      format.format_id &&
      format.url &&
      String(format.protocol || "").match(/https?/),
  );
}

function pickBest(list, score) {
  return list.reduce((best, item) => (!best || score(item) > score(best) ? item : best), null);
}

function formatSize(format) {
  return format.filesize || format.filesize_approx || 0;
}

function formatSpecFor(info, id) {
  const formats = usableFormats(info);
  if (id === "best") {
    return "bestvideo[height<=2160]+bestaudio/best[height<=2160]/best";
  }
  if (id.startsWith("video:")) {
    const height = Number(id.split(":")[1]);
    const progressive = formats.filter(
      (format) =>
        format.height === height &&
        format.vcodec !== "none" &&
        format.acodec !== "none" &&
        ["mp4", "webm"].includes(String(format.ext).toLowerCase()),
    );
    if (progressive.length) {
      const best = pickBest(progressive, (format) => formatSize(format) || format.tbr || 0);
      return best.format_id;
    }
    const video = formats.filter(
      (format) => format.height === height && format.vcodec !== "none" && format.acodec === "none",
    );
    const audio = pickBest(
      formats.filter((format) => format.vcodec === "none" && format.acodec !== "none"),
      (format) => format.tbr || formatSize(format) || 0,
    );
    if (!video.length || !audio) return null;
    const bestVideo = pickBest(video, (format) => format.tbr || formatSize(format) || 0);
    return `${bestVideo.format_id}+${audio.format_id}`;
  }
  if (id === "audio:m4a") {
    const m4a = formats.filter(
      (format) => format.vcodec === "none" && format.acodec !== "none" && format.ext === "m4a",
    );
    if (!m4a.length) return null;
    return pickBest(m4a, (format) => format.tbr || 0).format_id;
  }
  if (["audio:mp3", "audio:wav", "audio:best"].includes(id)) {
    const audio = formats.filter((format) => format.vcodec === "none" && format.acodec !== "none");
    if (!audio.length) return null;
    return pickBest(audio, (format) => format.tbr || 0).format_id;
  }
  return null;
}

export function formatOptions(info) {
  const formats = usableFormats(info);
  const options = [
    {
      id: "best",
      label: "Best Available",
      detail: "Kualitas tertinggi yang tersedia",
      group: "video",
      tag: "Pilihan",
      size: 0,
      spec: formatSpecFor(info, "best"),
    },
  ];

  for (const height of [2160, 1440, 1080, 720, 480, 360]) {
    const id = `video:${height}`;
    const spec = formatSpecFor(info, id);
    if (!spec) continue;
    const related = formats.filter((format) => format.height === height);
    options.push({
      id,
      label: `${height}p${height >= 720 ? " HD" : ""}`,
      detail: height >= 2160 ? "4K" : height >= 1440 ? "2K" : height >= 1080 ? "Full HD" : "Video + audio",
      group: "video",
      tag: height >= 1080 ? "HD" : "",
      size: related.reduce((sum, format) => sum + formatSize(format), 0),
      spec,
    });
  }

  const audioFormats = formats.filter((format) => format.vcodec === "none" && format.acodec !== "none");
  const audioSpecs = [
    ["audio:m4a", "M4A", "Audio asli"],
    ["audio:mp3", "MP3", "192 kbps"],
    ["audio:wav", "WAV", "Audio tanpa kompresi"],
    ["audio:best", "Best Audio", "Kualitas audio terbaik"],
  ];
  for (const [id, label, detail] of audioSpecs) {
    const spec = formatSpecFor(info, id);
    if (!spec) continue;
    options.push({ id, label, detail, group: "audio", tag: "", size: formatSize(audioFormats[0] || {}), spec });
  }
  return options;
}

export async function analyze(url) {
  const { stdout } = await runYtDlp([
    "--dump-single-json",
    "--skip-download",
    "--no-playlist",
    "--no-warnings",
    "--socket-timeout",
    "20",
    "--retries",
    "1",
    url,
  ]);
  const info = JSON.parse(stdout);
  return {
    title: info.title || "Tanpa judul",
    thumbnail: info.thumbnail || "",
    channel: info.channel || info.uploader || "",
    duration: Number(info.duration || 0),
    platform: info.extractor_key || info.extractor || "Web",
    formats: formatOptions(info),
    _info: info,
  };
}
