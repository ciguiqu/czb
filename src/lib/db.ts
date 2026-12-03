/**
 * SQLite 数据库封装（Node 22 内置 node:sqlite，零原生编译）
 * 表结构：users（用户）、works（作品库）、favorites（收藏）、user_profiles（个人资料）
 */
import { DatabaseSync } from "node:sqlite";
import path from "path";
import fs from "fs";

const DB_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
const DB_PATH = path.join(DB_DIR, "zhimei.db");

let _db: DatabaseSync | null = null;

/** 获取数据库单例，自动建表 */
export function getDB(): DatabaseSync {
  if (_db) return _db;
  _db = new DatabaseSync(DB_PATH);
  _db.exec("PRAGMA journal_mode = WAL;");  // WAL 模式提升并发读写性能
  _db.exec("PRAGMA foreign_keys = ON;");  // 开启外键约束
  migrate(_db);
  return _db;
}

/** 自动建表/迁移 */
function migrate(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS works (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_email TEXT NOT NULL,
      work_type TEXT NOT NULL,
      title TEXT,
      content TEXT,
      file_data BLOB,
      file_name TEXT,
      mime_type TEXT,
      meta TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_email TEXT NOT NULL,
      work_id INTEGER NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_email, work_id)
    );
    CREATE TABLE IF NOT EXISTS user_profiles (
      email TEXT PRIMARY KEY,
      nickname TEXT,
      avatar BLOB,
      avatar_mime TEXT,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

// ---------- 用户 ----------
export function getUser(email: string) {
  const row = getDB()
    .prepare("SELECT email, password_hash FROM users WHERE email = ?")
    .get(email) as unknown as { email: string; password_hash: string } | undefined;
  return row || null;
}

export function createUser(email: string, passwordHash: string): boolean {
  try {
    getDB()
      .prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)")
      .run(email, passwordHash);
    return true;
  } catch {
    return false;
  }
}

export function updatePassword(email: string, hash: string) {
  getDB().prepare("UPDATE users SET password_hash=? WHERE email=?").run(hash, email);
}

// ---------- 作品 ----------
export interface Work {
  id: number;
  user_email: string;
  work_type: string;
  title: string | null;
  content: string | null;
  file_data: Buffer | Uint8Array | null;
  file_name: string | null;
  mime_type: string | null;
  meta: string | null;
  created_at: string;
}

export function addWork(
  email: string,
  workType: string,
  title: string,
  content: string | null,
  fileData: Buffer | Uint8Array | null,
  fileName: string | null,
  mimeType: string | null,
  meta: Record<string, unknown>
): number {
  const r = getDB()
    .prepare(
      `INSERT INTO works (user_email, work_type, title, content, file_data, file_name, mime_type, meta)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      email,
      workType,
      title,
      content,
      fileData,
      fileName,
      mimeType,
      JSON.stringify(meta || {})
    );
  return Number(r.lastInsertRowid);
}

export function getWorks(email: string, workType?: string | null): Work[] {
  const db = getDB();
  if (workType && workType !== "全部") {
    return db
      .prepare(
        "SELECT * FROM works WHERE user_email=? AND work_type=? ORDER BY id DESC LIMIT 500"
      )
      .all(email, workType) as unknown as Work[];
  }
  return db
    .prepare("SELECT * FROM works WHERE user_email=? ORDER BY id DESC LIMIT 500")
    .all(email) as unknown as Work[];
}

export function getWork(id: number, email: string): Work | null {
  return (
    (getDB()
      .prepare("SELECT * FROM works WHERE id=? AND user_email=?")
      .get(id, email) as unknown as Work | undefined) || null
  );
}

export function deleteWork(id: number, email: string) {
  const db = getDB();
  db.prepare("DELETE FROM works WHERE id=? AND user_email=?").run(id, email);
  db.prepare("DELETE FROM favorites WHERE work_id=?").run(id);
}

// ---------- 收藏 ----------
export function addFavorite(email: string, workId: number) {
  getDB()
    .prepare("INSERT OR IGNORE INTO favorites (user_email, work_id) VALUES (?, ?)")
    .run(email, workId);
}
export function removeFavorite(email: string, workId: number) {
  getDB()
    .prepare("DELETE FROM favorites WHERE user_email=? AND work_id=?")
    .run(email, workId);
}
export function isFavorite(email: string, workId: number): boolean {
  const r = getDB()
    .prepare("SELECT 1 FROM favorites WHERE user_email=? AND work_id=?")
    .get(email, workId);
  return !!r;
}
export function getFavoriteWorks(email: string): Work[] {
  return getDB()
    .prepare(
      `SELECT w.* FROM favorites f JOIN works w ON f.work_id=w.id
       WHERE f.user_email=? ORDER BY f.id DESC`
    )
    .all(email) as unknown as Work[];
}

// ---------- 资料 ----------
export function getProfile(email: string) {
  const row = getDB()
    .prepare("SELECT * FROM user_profiles WHERE email=?")
    .get(email) as unknown as
    | { email: string; nickname: string | null; avatar: Buffer | Uint8Array | null; avatar_mime: string | null }
    | undefined;
  if (row) return row;
  return { email, nickname: email.split("@")[0], avatar: null, avatar_mime: null };
}

export function saveProfile(
  email: string,
  nickname: string,
  avatar: Buffer | Uint8Array | null,
  avatarMime: string | null
) {
  const db = getDB();
  const exists = db.prepare("SELECT email FROM user_profiles WHERE email=?").get(email);
  db.prepare(
    `INSERT INTO user_profiles (email, nickname, avatar, avatar_mime) VALUES (?, ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET
       nickname=excluded.nickname,
       avatar=COALESCE(excluded.avatar, user_profiles.avatar),
       avatar_mime=COALESCE(excluded.avatar_mime, user_profiles.avatar_mime),
       updated_at=CURRENT_TIMESTAMP`
  ).run(email, nickname, avatar, avatarMime);
}
