import path from "node:path";
import express from "express";
import rateLimit from "express-rate-limit";
import { CONFIG } from "./config.js";
import { assertPublicUrl, cleanFilename, validateFormatId } from "./security.js";
import { analyze, friendlyError, ytDlpVersion } from "./ytdlp.js";
import { startDownload, cancelDownload, getTask, isOwner, subscribe, outputPathFor } from "./downloader.js";
import { store } from "./store.js";
import { session } from "./session.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "32kb" }));
app.use(session);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Terlalu banyak permintaan. Coba lagi beberapa menit." },
});

let versionCache = { value: "", at: 0 };

app.get("/api/health", async (_req, res) => {
  try {
    if (!versionCache.value || Date.now() - versionCache.at > 10 * 60 * 1000) {
      versionCache = { value: await ytDlpVersion(), at: Date.now() };
    }
    res.json({
      ok: true,
      ytDlp: versionCache.value,
      maxConcurrent: CONFIG.maxConcurrent,
      uptime: Math.round(process.uptime()),
    });
  } catch (error) {
    res.status(503).json({ ok: false, error: friendlyError(error) });
  }
});

app.post("/api/analyze", apiLimiter, async (req, res) => {
  try {
    const url = await assertPublicUrl(req.body?.url);
    const result = await analyze(url);
    res.json({
      url,
      title: result.title,
      thumbnail: result.thumbnail,
      channel: result.channel,
      duration: result.duration,
      platform: result.platform,
      formats: result.formats.map(({ spec, ...format }) => format),
    });
  } catch (error) {
    res.status(400).json({ error: friendlyError(error) });
  }
});

app.post("/api/download", apiLimiter, async (req, res) => {
  try {
    const url = await assertPublicUrl(req.body?.url);
    const formatId = validateFormatId(req.body?.format);
    const task = startDownload({
      url,
      formatId,
      title: cleanFilename(req.body?.title, "video"),
      thumbnail: String(req.body?.thumbnail || "").slice(0, 2048),
      platform: String(req.body?.platform || "Web").slice(0, 80),
      label: String(req.body?.label || formatId).slice(0, 80),
      resolution: String(req.body?.resolution || "").slice(0, 40),
      userId: req.userId,
    });
    res.status(202).json(task);
  } catch (error) {
    res.status(400).json({ error: friendlyError(error) });
  }
});

app.get("/api/download/:id/progress", (req, res) => {
  if (!isOwner(req.params.id, req.userId) || !getTask(req.params.id)) {
    return res.status(404).json({ error: "Proses tidak ditemukan." });
  }
  const unsubscribe = subscribe(req.params.id, res);
  const heartbeat = setInterval(() => res.write(": ping\n\n"), 15000);
  res.on("close", () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
});

app.post("/api/download/:id/cancel", (req, res) => {
  if (!isOwner(req.params.id, req.userId)) {
    return res.status(404).json({ error: "Proses tidak ditemukan." });
  }
  const ok = cancelDownload(req.params.id);
  if (!ok) return res.status(404).json({ error: "Proses tidak ditemukan atau sudah selesai." });
  res.json({ ok: true });
});

app.get("/api/download/:id/file", (req, res) => {
  const history = store.getForUser(req.params.id, req.userId);
  const full = history ? outputPathFor(req.params.id) : null;
  if (!full || !history) return res.status(404).json({ error: "File tidak ditemukan atau sudah dihapus." });
  res.download(full, cleanFilename(history.filename, "video"));
});

app.get("/api/history", (req, res) => {
  res.json(store.listForUser(req.userId, 30));
});

app.delete("/api/history/:id", (req, res) => {
  const removed = store.removeForUser(req.params.id, req.userId);
  if (!removed) return res.status(404).json({ error: "Riwayat tidak ditemukan." });
  res.json({ ok: true });
});

if (CONFIG.distDir) {
  app.use(express.static(CONFIG.distDir));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(CONFIG.distDir, "index.html"));
  });
}

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Ada kesalahan pada server." });
});

export default app;
