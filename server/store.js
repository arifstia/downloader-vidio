import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { CONFIG } from "./config.js";

fs.mkdirSync(path.dirname(CONFIG.dbPath), { recursive: true });

const db = new DatabaseSync(CONFIG.dbPath);
db.exec(`
  CREATE TABLE IF NOT EXISTS downloads (
    id TEXT PRIMARY KEY,
    url TEXT NOT NULL,
    title TEXT NOT NULL,
    thumbnail TEXT DEFAULT '',
    platform TEXT DEFAULT '',
    format_id TEXT NOT NULL,
    label TEXT DEFAULT '',
    resolution TEXT DEFAULT '',
    filename TEXT DEFAULT '',
    size INTEGER DEFAULT 0,
    status TEXT NOT NULL,
    error TEXT DEFAULT '',
    created_at INTEGER NOT NULL
  )
`);

export const store = {
  add(entry) {
    db.prepare(
      `INSERT INTO downloads
       (id, url, title, thumbnail, platform, format_id, label, resolution, filename, size, status, error, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      entry.id,
      entry.url,
      entry.title,
      entry.thumbnail || "",
      entry.platform || "",
      entry.format_id,
      entry.label || "",
      entry.resolution || "",
      entry.filename || "",
      entry.size || 0,
      entry.status,
      entry.error || "",
      entry.created_at,
    );
  },

  update(id, patch) {
    const allowed = ["filename", "size", "status", "error"];
    const entries = Object.entries(patch).filter(([key]) => allowed.includes(key));
    if (!entries.length) return;
    const sql = `UPDATE downloads SET ${entries.map(([key]) => `${key} = ?`).join(", ")} WHERE id = ?`;
    db.prepare(sql).run(...entries.map(([, value]) => value), id);
  },

  get(id) {
    return db.prepare("SELECT * FROM downloads WHERE id = ?").get(id) || null;
  },

  list(limit = 30) {
    return db.prepare("SELECT * FROM downloads ORDER BY created_at DESC LIMIT ?").all(limit);
  },

  remove(id) {
    db.prepare("DELETE FROM downloads WHERE id = ?").run(id);
  },

  removeOld(cutoff) {
    db.prepare("DELETE FROM downloads WHERE created_at < ? AND status != 'downloading'").run(cutoff);
  },
};
