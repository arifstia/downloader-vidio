import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { CONFIG } from "./config.js";
import { cleanFilename } from "./security.js";
import { store } from "./store.js";
import { analyze, friendlyError } from "./ytdlp.js";

const tasks = new Map();
const subscribers = new Map();
const queue = [];
let running = 0;

fs.mkdirSync(CONFIG.downloadDir, { recursive: true });

function snapshot(task) {
  return {
    id: task.id,
    status: task.status,
    phase: task.phase,
    percent: task.percent,
    downloaded: task.downloaded,
    total: task.total,
    speed: task.speed,
    eta: task.eta,
    filename: task.filename,
    size: task.size,
    error: task.error,
  };
}

function broadcast(task) {
  const clients = subscribers.get(task.id);
  if (!clients) return;
  const payload = `event: progress\ndata: ${JSON.stringify(snapshot(task))}\n\n`;
  for (const res of clients) res.write(payload);
  if (["done", "error", "canceled"].includes(task.status)) {
    for (const res of clients) res.end();
    subscribers.delete(task.id);
  }
}

function update(task, patch, notify = true) {
  Object.assign(task, patch);
  if (notify) broadcast(task);
}

export function isOwner(id, userId) {
  const active = tasks.get(id);
  if (active) return active.userId === userId;
  const history = store.get(id);
  return Boolean(history && history.user_id === userId);
}

export function getTask(id) {
  const active = tasks.get(id);
  if (active) return snapshot(active);
  const history = store.get(id);
  if (!history) return null;
  return {
    id: history.id,
    status: history.status,
    phase: history.status === "done" ? "Selesai" : history.status,
    percent: history.status === "done" ? 100 : 0,
    downloaded: history.size || 0,
    total: history.size || 0,
    speed: 0,
    eta: 0,
    filename: history.filename,
    size: history.size,
    error: history.error,
  };
}

export function subscribe(id, res) {
  if (!subscribers.has(id)) subscribers.set(id, new Set());
  subscribers.get(id).add(res);
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();
  const task = tasks.get(id);
  if (task) res.write(`event: progress\ndata: ${JSON.stringify(snapshot(task))}\n\n`);
  return () => {
    subscribers.get(id)?.delete(res);
  };
}

function pickOutputFile(id) {
  const files = fs
    .readdirSync(CONFIG.downloadDir)
    .filter((name) => name.startsWith(`${id}.`) && !/\.(part|ytdl|temp|frag)$/.test(name))
    .map((name) => {
      const full = path.join(CONFIG.downloadDir, name);
      return { full, size: fs.statSync(full).size };
    })
    .sort((a, b) => b.size - a.size);
  return files[0] || null;
}

async function runJob(job) {
  const task = tasks.get(job.id);
  if (!task || task.cancelRequested) return;
  try {
    const analysis = await analyze(job.url);
    if (task.cancelRequested) return;
    const option = analysis.formats.find((format) => format.id === job.formatId);
    if (!option || !option.spec) throw new Error("Format tidak lagi tersedia dari sumber.");
    update(task, { phase: "Menghubungi sumber..." });

    const ext = option.group === "audio" && option.id === "audio:mp3" ? "mp3"
      : option.group === "audio" && option.id === "audio:wav" ? "wav"
      : option.group === "audio" && option.id === "audio:m4a" ? "m4a"
      : "mp4";

    const args = [
      "--newline",
      "--no-warnings",
      "--no-playlist",
      "--socket-timeout",
      "30",
      "--retries",
      "2",
      "--max-filesize",
      String(CONFIG.maxBytes),
      "--match-filter",
      `duration <= ${CONFIG.maxDuration}`,
      "--progress-template",
      "DV|%(progress.status)s|%(progress.downloaded_bytes)s|%(progress.total_bytes)s|%(progress.speed)s|%(progress.eta)s",
      "-f",
      option.spec,
      "-o",
      path.join(CONFIG.downloadDir, `${job.id}.%(ext)s`),
    ];

    if (option.group === "video") args.push("--merge-output-format", "mp4");
    if (option.id === "audio:mp3") args.push("-x", "--audio-format", "mp3", "--audio-quality", "192K");
    if (option.id === "audio:wav") args.push("-x", "--audio-format", "wav");
    args.push(job.url);

    update(task, { status: "downloading", phase: "Mengunduh..." });

    await new Promise((resolve, reject) => {
      const child = spawn(CONFIG.ytDlpBin, args, { stdio: ["ignore", "pipe", "pipe"] });
      task.child = child;
      let stdoutBuffer = "";
      let stderr = "";
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          child.kill("SIGKILL");
          reject(new Error("Proses unduhan timeout."));
        }
      }, CONFIG.downloadTimeout);

      child.stdout.on("data", (chunk) => {
        stdoutBuffer += chunk.toString();
        const lines = stdoutBuffer.split("\n");
        stdoutBuffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("DV|")) continue;
          const [, status, downloadedRaw, totalRaw, speedRaw, etaRaw] = line.split("|");
          const downloaded = Number(downloadedRaw) || 0;
          const total = Number(totalRaw) || 0;
          if (status === "downloading") {
            update(task, {
              percent: total ? Math.min(100, Math.round((downloaded / total) * 1000) / 10) : 0,
              downloaded,
              total,
              speed: Number(speedRaw) || 0,
              eta: Number(etaRaw) || 0,
            });
          } else if (status === "finished") {
            update(task, { percent: 99, phase: "Memproses file...", downloaded, total });
          }
        }
      });

      child.stderr.on("data", (chunk) => {
        stderr += chunk.toString();
      });

      child.on("error", (error) => {
        settled = true;
        clearTimeout(timer);
        reject(new Error(error.message));
      });

      child.on("close", (code) => {
        settled = true;
        clearTimeout(timer);
        if (task.cancelRequested) return resolve();
        if (code !== 0) return reject(new Error(stderr.trim() || `yt-dlp keluar dengan kode ${code}.`));
        resolve();
      });
    });

    if (task.cancelRequested) return;

    const output = pickOutputFile(job.id);
    if (!output) throw new Error("File hasil unduhan tidak ditemukan.");
    const finalName = `${cleanFilename(job.title)}.${ext}`;

    update(task, {
      status: "done",
      phase: "Selesai",
      percent: 100,
      filename: finalName,
      size: output.size,
    });
    store.update(job.id, { filename: finalName, size: output.size, status: "done", error: "" });
  } catch (error) {
    const message = friendlyError(error);
    update(task, { status: "error", phase: "Gagal", error: message });
    store.update(job.id, { status: "error", error: message });
  }
}

function pump() {
  while (running < CONFIG.maxConcurrent && queue.length) {
    const job = queue.shift();
    running += 1;
    runJob(job).finally(() => {
      running -= 1;
      pump();
    });
  }
}

export function startDownload({ url, formatId, title, thumbnail, platform, label, resolution, userId }) {
  const id = randomUUID();
  const task = {
    id,
    userId,
    status: "queued",
    phase: "Menunggu antrean...",
    percent: 0,
    downloaded: 0,
    total: 0,
    speed: 0,
    eta: 0,
    filename: "",
    size: 0,
    error: "",
    child: null,
    cancelRequested: false,
  };
  tasks.set(id, task);
  setTimeout(() => tasks.delete(id), 10 * 60 * 1000).unref();
  store.add({
    id,
    userId,
    url,
    title: title || "Tanpa judul",
    thumbnail: thumbnail || "",
    platform: platform || "Web",
    format_id: formatId,
    label: label || formatId,
    resolution: resolution || "",
    status: "queued",
    created_at: Date.now(),
  });
  queue.push({ id, url, formatId, title, thumbnail, platform, label, resolution });
  pump();
  return snapshot(task);
}

export function cancelDownload(id) {
  const task = tasks.get(id);
  if (!task || ["done", "error", "canceled"].includes(task.status)) return false;
  task.cancelRequested = true;
  task.child?.kill("SIGTERM");
  update(task, { status: "canceled", phase: "Dibatalkan", error: "Unduhan dibatalkan." });
  store.update(id, { status: "canceled", error: "Unduhan dibatalkan." });
  return true;
}

export function outputPathFor(id) {
  const history = store.get(id);
  if (!history || history.status !== "done") return null;
  const output = pickOutputFile(id);
  return output ? output.full : null;
}

export function cleanupDownloads() {
  const cutoff = Date.now() - CONFIG.retentionHours * 3600 * 1000;
  for (const name of fs.readdirSync(CONFIG.downloadDir)) {
    const full = path.join(CONFIG.downloadDir, name);
    try {
      if (fs.statSync(full).mtimeMs < cutoff) fs.rmSync(full, { force: true });
    } catch {
      // File bisa hilang saat pembersihan berjalan.
    }
  }
  store.removeOld(cutoff);
}

cleanupDownloads();
setInterval(cleanupDownloads, 30 * 60 * 1000).unref();
