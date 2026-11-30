import path from "node:path";

const root = process.cwd();

export const CONFIG = {
  host: process.env.HOST || "0.0.0.0",
  port: Number(process.env.PORT || 8787),
  ytDlpBin: process.env.YTDLP_BIN || "yt-dlp",
  downloadDir: path.resolve(process.env.DOWNLOAD_DIR || path.join(root, "storage/downloads")),
  dbPath: path.resolve(process.env.DB_PATH || path.join(root, "storage/history.sqlite")),
  distDir: path.resolve(process.env.DIST_DIR || path.join(root, "dist")),
  maxConcurrent: Number(process.env.MAX_CONCURRENT || 2),
  maxBytes: Number(process.env.MAX_BYTES || 500 * 1024 * 1024),
  maxDuration: Number(process.env.MAX_DURATION || 7200),
  analyzeTimeout: Number(process.env.ANALYZE_TIMEOUT || 60000),
  downloadTimeout: Number(process.env.DOWNLOAD_TIMEOUT || 1800000),
  retentionHours: Number(process.env.RETENTION_HOURS || 3),
};
