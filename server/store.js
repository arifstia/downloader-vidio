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

const columns = db.prepare("PRAGMA table_info(downloads)").all();
if (!columns.some((column) => column.name === "user_id")) {
  db.exec("ALTER TABLE downloads ADD COLUMN user_id TEXT NOT NULL DEFAULT ''");
}

export const store = {
  add(entry) {
    db.prepare(
      `INSERT INTO downloads
       (id, user_id, url, title, thumbnail, platform, format_id, label, resolution, filename, size, status, error, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      entry.id,
      entry.userId || "",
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

  getForUser(id, userId) {
    return db.prepare("SELECT * FROM downloads WHERE id = ? AND user_id = ?").get(id, userId) || null;
  },

  listForUser(userId, limit = 30) {
    return db
      .prepare("SELECT * FROM downloads WHERE user_id = ? ORDER BY created_at DESC LIMIT ?")
      .all(userId, limit);
  },

  remove(id) {
    db.prepare("DELETE FROM downloads WHERE id = ?").run(id);
  },

  removeForUser(id, userId) {
    return db.prepare("DELETE FROM downloads WHERE id = ? AND user_id = ?").run(id, userId).changes > 0;
  },

  removeOld(cutoff) {
    db.prepare("DELETE FROM downloads WHERE created_at < ? AND status != 'downloading'").run(cutoff);
  },
};
