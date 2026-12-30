import Database from "better-sqlite3";
import path from "path";

/**
 * Get database path from environment or use default
 */
function getDbPath(): string {
  if (process.env.WAITLIST_DB_PATH) {
    return process.env.WAITLIST_DB_PATH;
  }
  return path.join(process.cwd(), "data", "waitlist.db");
}

let db: Database.Database | null = null;

/**
 * Get or create database instance (singleton)
 */
export function getDb(): Database.Database {
  if (!db) {
    const DB_PATH = getDbPath();

    const fs = require("fs");
    const dataDir = path.dirname(DB_PATH);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    db = new Database(DB_PATH);
    initSchema(db);
  }

  return db;
}

/**
 * Initialize database schema
 */
function initSchema(database: Database.Database) {
  database.exec(`
    -- Original waitlist table
    CREATE TABLE IF NOT EXISTS waitlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      mode TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      ip TEXT NOT NULL DEFAULT '',
      userAgent TEXT NOT NULL DEFAULT '',
      UNIQUE(email, mode)
    );

    CREATE INDEX IF NOT EXISTS idx_waitlist_email ON waitlist(email);
    CREATE INDEX IF NOT EXISTS idx_waitlist_mode ON waitlist(mode);
    CREATE INDEX IF NOT EXISTS idx_waitlist_timestamp ON waitlist(timestamp DESC);

    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      bio TEXT DEFAULT '',
      photo_url TEXT DEFAULT '',
      gender TEXT NOT NULL CHECK(gender IN ('male', 'female')),
      mode TEXT NOT NULL CHECK(mode IN ('dating', 'bff')),
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'active', 'waitlisted', 'suspended')),
      last_mode_change TEXT,
      consecutive_rejects INTEGER NOT NULL DEFAULT 0,
      scheduled_pass_count INTEGER NOT NULL DEFAULT 0,
      suspended_until TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_gender ON users(gender);
    CREATE INDEX IF NOT EXISTS idx_users_mode ON users(mode);
    CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

    -- Refresh tokens
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
    CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens(token_hash);

    -- User waitlist (for gender balance)
    CREATE TABLE IF NOT EXISTS user_waitlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL UNIQUE,
      mode TEXT NOT NULL,
      position INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_user_waitlist_mode ON user_waitlist(mode);
    CREATE INDEX IF NOT EXISTS idx_user_waitlist_position ON user_waitlist(position);

    -- Posts (150 char, ephemeral)
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL CHECK(length(content) <= 150),
      mode TEXT NOT NULL CHECK(mode IN ('dating', 'bff')),
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_posts_user ON posts(user_id);
    CREATE INDEX IF NOT EXISTS idx_posts_mode ON posts(mode);
    CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_posts_expires ON posts(expires_at);

    -- Post likes
    CREATE TABLE IF NOT EXISTS post_likes (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(post_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_post_likes_post ON post_likes(post_id);
    CREATE INDEX IF NOT EXISTS idx_post_likes_user ON post_likes(user_id);

    -- Swipes (discovery)
    CREATE TABLE IF NOT EXISTS swipes (
      id TEXT PRIMARY KEY,
      swiper_id TEXT NOT NULL,
      swiped_id TEXT NOT NULL,
      action TEXT NOT NULL CHECK(action IN ('like', 'pass')),
      mode TEXT NOT NULL CHECK(mode IN ('dating', 'bff')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (swiper_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (swiped_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(swiper_id, swiped_id, mode)
    );

    CREATE INDEX IF NOT EXISTS idx_swipes_swiper ON swipes(swiper_id);
    CREATE INDEX IF NOT EXISTS idx_swipes_swiped ON swipes(swiped_id);
    CREATE INDEX IF NOT EXISTS idx_swipes_mode ON swipes(mode);

    -- Matches (mutual likes)
    CREATE TABLE IF NOT EXISTS matches (
      id TEXT PRIMARY KEY,
      user1_id TEXT NOT NULL,
      user2_id TEXT NOT NULL,
      mode TEXT NOT NULL CHECK(mode IN ('dating', 'bff')),
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'scheduled', 'completed', 'expired')),
      scheduled_call_at TEXT,
      call_completed_at TEXT,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user1_id, user2_id, mode)
    );

    CREATE INDEX IF NOT EXISTS idx_matches_user1 ON matches(user1_id);
    CREATE INDEX IF NOT EXISTS idx_matches_user2 ON matches(user2_id);
    CREATE INDEX IF NOT EXISTS idx_matches_mode ON matches(mode);
    CREATE INDEX IF NOT EXISTS idx_matches_status ON matches(status);
    CREATE INDEX IF NOT EXISTS idx_matches_expires ON matches(expires_at);

    -- Video uploads
    CREATE TABLE IF NOT EXISTS video_uploads (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      s3_key TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'uploading', 'processing', 'completed', 'failed')),
      file_size INTEGER,
      duration_seconds INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_video_uploads_user ON video_uploads(user_id);
    CREATE INDEX IF NOT EXISTS idx_video_uploads_status ON video_uploads(status);

    -- Gender counters (fast balance checks)
    CREATE TABLE IF NOT EXISTS gender_counters (
      mode TEXT NOT NULL,
      gender TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (mode, gender)
    );

    -- Initialize gender counters
    INSERT OR IGNORE INTO gender_counters (mode, gender, count) VALUES ('dating', 'male', 0);
    INSERT OR IGNORE INTO gender_counters (mode, gender, count) VALUES ('dating', 'female', 0);
    INSERT OR IGNORE INTO gender_counters (mode, gender, count) VALUES ('bff', 'male', 0);
    INSERT OR IGNORE INTO gender_counters (mode, gender, count) VALUES ('bff', 'female', 0);

    -- Daily limits
    CREATE TABLE IF NOT EXISTS daily_limits (
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      post_count INTEGER NOT NULL DEFAULT 0,
      like_count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, date),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_daily_limits_date ON daily_limits(date);

    -- Vouches (Referral system)
    CREATE TABLE IF NOT EXISTS vouches (
      id TEXT PRIMARY KEY,
      voucher_id TEXT NOT NULL,
      vouchee_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'revoked', 'expired')),
      voucher_score_at_time INTEGER NOT NULL,
      vouchee_score_at_time INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      revoke_reason TEXT,
      FOREIGN KEY (voucher_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (vouchee_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(voucher_id, vouchee_id)
    );

    CREATE INDEX IF NOT EXISTS idx_vouches_voucher ON vouches(voucher_id);
    CREATE INDEX IF NOT EXISTS idx_vouches_vouchee ON vouches(vouchee_id);
    CREATE INDEX IF NOT EXISTS idx_vouches_status ON vouches(status);
    CREATE INDEX IF NOT EXISTS idx_vouches_created ON vouches(created_at);

    -- Vouch penalties (when vouchee gets banned)
    CREATE TABLE IF NOT EXISTS vouch_penalties (
      id TEXT PRIMARY KEY,
      voucher_id TEXT NOT NULL,
      vouchee_id TEXT NOT NULL,
      vouch_id TEXT NOT NULL,
      penalty_points INTEGER NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (voucher_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (vouchee_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (vouch_id) REFERENCES vouches(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_vouch_penalties_voucher ON vouch_penalties(voucher_id);

    -- Video call sessions
    CREATE TABLE IF NOT EXISTS call_sessions (
      id TEXT PRIMARY KEY,
      match_id TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'active', 'completed', 'cancelled')),
      started_at TEXT,
      ended_at TEXT,
      duration_seconds INTEGER,
      icebreaker_questions TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_call_sessions_match ON call_sessions(match_id);
    CREATE INDEX IF NOT EXISTS idx_call_sessions_status ON call_sessions(status);

    -- Match verdicts (post-call decisions)
    CREATE TABLE IF NOT EXISTS match_verdicts (
      id TEXT PRIMARY KEY,
      match_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      verdict TEXT NOT NULL CHECK(verdict IN ('accept', 'reject')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(match_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_match_verdicts_match ON match_verdicts(match_id);

    -- Direct message conversations (opened after mutual accept)
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      match_id TEXT NOT NULL UNIQUE,
      user1_id TEXT NOT NULL,
      user2_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'blocked', 'archived', 'expired_no_meetup')),
      physical_meetup_deadline TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
      FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_conversations_match ON conversations(match_id);
    CREATE INDEX IF NOT EXISTS idx_conversations_users ON conversations(user1_id, user2_id);

    -- Direct messages
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      content TEXT NOT NULL,
      read_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at DESC);

    -- Physical meetup check-ins (GPS based)
    CREATE TABLE IF NOT EXISTS meetup_checkins (
      id TEXT PRIMARY KEY,
      match_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      checked_in_at TEXT NOT NULL,
      FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(match_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_meetup_checkins_match ON meetup_checkins(match_id);

    -- Physical meetups (completed when both check in within 50m)
    CREATE TABLE IF NOT EXISTS physical_meetups (
      id TEXT PRIMARY KEY,
      match_id TEXT NOT NULL UNIQUE,
      completed_at TEXT NOT NULL,
      location_lat REAL NOT NULL,
      location_lng REAL NOT NULL,
      FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_physical_meetups_match ON physical_meetups(match_id);

    -- Discipline events history
    CREATE TABLE IF NOT EXISTS discipline_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      event_type TEXT NOT NULL CHECK(event_type IN ('excessive_selectivity', 'pass_suspension', 'meetup_no_show', 'score_penalty')),
      details TEXT,
      penalty_applied TEXT,
      created_at TEXT NOT NULL,
      expires_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_discipline_events_user ON discipline_events(user_id);
    CREATE INDEX IF NOT EXISTS idx_discipline_events_type ON discipline_events(event_type);
  `);
}

// ============ Types ============

export type Gender = "male" | "female";
export type Mode = "dating" | "bff";
export type UserStatus = "pending" | "active" | "waitlisted" | "suspended";
export type SwipeAction = "like" | "pass";
export type VideoStatus = "pending" | "uploading" | "processing" | "completed" | "failed";

export interface WaitlistEntry {
  id?: number;
  email: string;
  mode: "dating" | "bff" | "social";
  timestamp: string;
  ip: string;
  userAgent: string;
}

export interface User {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  bio: string;
  photo_url: string;
  gender: Gender;
  mode: Mode;
  status: UserStatus;
  last_mode_change: string | null;
  consecutive_rejects: number;
  scheduled_pass_count: number;
  suspended_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface RefreshToken {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  created_at: string;
}

export interface UserWaitlist {
  id: number;
  user_id: string;
  mode: Mode;
  position: number;
  created_at: string;
}

export interface Post {
  id: string;
  user_id: string;
  content: string;
  mode: Mode;
  created_at: string;
  expires_at: string;
}

export interface PostLike {
  id: string;
  post_id: string;
  user_id: string;
  created_at: string;
}

export interface Swipe {
  id: string;
  swiper_id: string;
  swiped_id: string;
  action: SwipeAction;
  mode: Mode;
  created_at: string;
}

export type MatchStatus = "pending" | "scheduled" | "completed" | "expired";

export interface Match {
  id: string;
  user1_id: string;
  user2_id: string;
  mode: Mode;
  status: MatchStatus;
  scheduled_call_at: string | null;
  call_completed_at: string | null;
  expires_at: string;
  created_at: string;
}

export interface VideoUpload {
  id: string;
  user_id: string;
  s3_key: string;
  status: VideoStatus;
  file_size: number | null;
  duration_seconds: number | null;
  created_at: string;
  updated_at: string;
}

export interface GenderCounter {
  mode: Mode;
  gender: Gender;
  count: number;
}

export interface DailyLimit {
  user_id: string;
  date: string;
  post_count: number;
  like_count: number;
}

export type VouchStatus = "active" | "revoked" | "expired";

export interface Vouch {
  id: string;
  voucher_id: string;
  vouchee_id: string;
  status: VouchStatus;
  voucher_score_at_time: number;
  vouchee_score_at_time: number;
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
  revoke_reason: string | null;
}

export interface VouchPenalty {
  id: string;
  voucher_id: string;
  vouchee_id: string;
  vouch_id: string;
  penalty_points: number;
  reason: string;
  created_at: string;
}

export type CallSessionStatus = "pending" | "active" | "completed" | "cancelled";
export type VerdictType = "accept" | "reject";
export type ConversationStatus = "active" | "blocked" | "archived" | "expired_no_meetup";

export interface CallSession {
  id: string;
  match_id: string;
  status: CallSessionStatus;
  started_at: string | null;
  ended_at: string | null;
  duration_seconds: number | null;
  icebreaker_questions: string | null; // JSON string
  created_at: string;
}

export interface MatchVerdict {
  id: string;
  match_id: string;
  user_id: string;
  verdict: VerdictType;
  created_at: string;
}

export interface Conversation {
  id: string;
  match_id: string;
  user1_id: string;
  user2_id: string;
  status: ConversationStatus;
  physical_meetup_deadline: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  read_at: string | null;
  created_at: string;
}

export interface MeetupCheckin {
  id: string;
  match_id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  checked_in_at: string;
}

export interface PhysicalMeetup {
  id: string;
  match_id: string;
  completed_at: string;
  location_lat: number;
  location_lng: number;
}

export type DisciplineEventType = "excessive_selectivity" | "pass_suspension" | "meetup_no_show" | "score_penalty";

export interface DisciplineEvent {
  id: string;
  user_id: string;
  event_type: DisciplineEventType;
  details: string | null;
  penalty_applied: string | null;
  created_at: string;
  expires_at: string | null;
}

// ============ Original Waitlist Functions ============

export function insertWaitlistEntry(entry: Omit<WaitlistEntry, "id">): {
  success: boolean;
  duplicate: boolean;
} {
  const database = getDb();

  try {
    const stmt = database.prepare(`
      INSERT INTO waitlist (email, mode, timestamp, ip, userAgent)
      VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(entry.email, entry.mode, entry.timestamp, entry.ip, entry.userAgent);

    return { success: true, duplicate: false };
  } catch (err: any) {
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE" || err.message.includes("UNIQUE constraint")) {
      return { success: true, duplicate: true };
    }
    throw err;
  }
}

export function getAllWaitlistEntries(): WaitlistEntry[] {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT id, email, mode, timestamp, ip, userAgent
    FROM waitlist
    ORDER BY timestamp DESC
  `);
  return stmt.all() as WaitlistEntry[];
}

export function getWaitlistCount(): number {
  const database = getDb();
  const stmt = database.prepare("SELECT COUNT(*) as count FROM waitlist");
  const result = stmt.get() as { count: number };
  return result.count;
}

export function entryExists(email: string, mode: string): boolean {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT 1 FROM waitlist WHERE email = ? AND mode = ? LIMIT 1
  `);
  const result = stmt.get(email, mode);
  return !!result;
}

// ============ User Functions ============

export function createUser(user: Omit<User, "created_at" | "updated_at" | "consecutive_rejects" | "scheduled_pass_count" | "suspended_until">): User {
  const database = getDb();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO users (id, email, password_hash, name, bio, photo_url, gender, mode, status, last_mode_change, consecutive_rejects, scheduled_pass_count, suspended_until, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, NULL, ?, ?)
  `);

  stmt.run(
    user.id,
    user.email,
    user.password_hash,
    user.name,
    user.bio || "",
    user.photo_url || "",
    user.gender,
    user.mode,
    user.status,
    user.last_mode_change,
    now,
    now
  );

  return {
    ...user,
    consecutive_rejects: 0,
    scheduled_pass_count: 0,
    suspended_until: null,
    created_at: now,
    updated_at: now,
  };
}

export function getUserById(id: string): User | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM users WHERE id = ?");
  return (stmt.get(id) as User) || null;
}

export function getUserByEmail(email: string): User | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM users WHERE email = ?");
  return (stmt.get(email) as User) || null;
}

export function updateUser(id: string, updates: Partial<Omit<User, "id" | "created_at">>): User | null {
  const database = getDb();
  const user = getUserById(id);
  if (!user) return null;

  const fields: string[] = [];
  const values: any[] = [];

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      fields.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (fields.length === 0) return user;

  fields.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(id);

  const stmt = database.prepare(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`);
  stmt.run(...values);

  return getUserById(id);
}

// ============ Refresh Token Functions ============

export function createRefreshToken(token: RefreshToken): void {
  const database = getDb();
  const stmt = database.prepare(`
    INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  stmt.run(token.id, token.user_id, token.token_hash, token.expires_at, token.created_at);
}

export function getRefreshTokenByHash(tokenHash: string): RefreshToken | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM refresh_tokens WHERE token_hash = ?");
  return (stmt.get(tokenHash) as RefreshToken) || null;
}

export function deleteRefreshToken(tokenHash: string): void {
  const database = getDb();
  const stmt = database.prepare("DELETE FROM refresh_tokens WHERE token_hash = ?");
  stmt.run(tokenHash);
}

export function deleteUserRefreshTokens(userId: string): void {
  const database = getDb();
  const stmt = database.prepare("DELETE FROM refresh_tokens WHERE user_id = ?");
  stmt.run(userId);
}

// ============ Gender Counter Functions ============

export function getGenderCounters(mode: Mode): { male: number; female: number } {
  const database = getDb();
  const stmt = database.prepare("SELECT gender, count FROM gender_counters WHERE mode = ?");
  const rows = stmt.all(mode) as GenderCounter[];

  const result = { male: 0, female: 0 };
  for (const row of rows) {
    result[row.gender] = row.count;
  }
  return result;
}

export function incrementGenderCounter(mode: Mode, gender: Gender): void {
  const database = getDb();
  const stmt = database.prepare("UPDATE gender_counters SET count = count + 1 WHERE mode = ? AND gender = ?");
  stmt.run(mode, gender);
}

export function decrementGenderCounter(mode: Mode, gender: Gender): void {
  const database = getDb();
  const stmt = database.prepare("UPDATE gender_counters SET count = count - 1 WHERE mode = ? AND gender = ? AND count > 0");
  stmt.run(mode, gender);
}

// ============ User Waitlist Functions ============

export function addToUserWaitlist(userId: string, mode: Mode): number {
  const database = getDb();

  const positionStmt = database.prepare("SELECT COALESCE(MAX(position), 0) + 1 as next_pos FROM user_waitlist WHERE mode = ?");
  const { next_pos } = positionStmt.get(mode) as { next_pos: number };

  const stmt = database.prepare(`
    INSERT INTO user_waitlist (user_id, mode, position, created_at)
    VALUES (?, ?, ?, ?)
  `);
  stmt.run(userId, mode, next_pos, new Date().toISOString());

  return next_pos;
}

export function getUserWaitlistPosition(userId: string): UserWaitlist | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM user_waitlist WHERE user_id = ?");
  return (stmt.get(userId) as UserWaitlist) || null;
}

export function removeFromUserWaitlist(userId: string): void {
  const database = getDb();
  const stmt = database.prepare("DELETE FROM user_waitlist WHERE user_id = ?");
  stmt.run(userId);
}

export function getWaitlistByMode(mode: Mode, limit: number = 100): UserWaitlist[] {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM user_waitlist WHERE mode = ? ORDER BY position ASC LIMIT ?");
  return stmt.all(mode, limit) as UserWaitlist[];
}

// ============ Post Functions ============

export function createPost(post: Omit<Post, "created_at" | "expires_at">): Post {
  const database = getDb();
  const now = new Date();
  const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours

  const stmt = database.prepare(`
    INSERT INTO posts (id, user_id, content, mode, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run(post.id, post.user_id, post.content, post.mode, now.toISOString(), expires.toISOString());

  return { ...post, created_at: now.toISOString(), expires_at: expires.toISOString() };
}

export function getPostById(id: string): Post | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM posts WHERE id = ?");
  return (stmt.get(id) as Post) || null;
}

export function getPostsByMode(mode: Mode, limit: number = 50, offset: number = 0): Post[] {
  const database = getDb();
  const now = new Date().toISOString();
  const stmt = database.prepare(`
    SELECT * FROM posts
    WHERE mode = ? AND expires_at > ?
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `);
  return stmt.all(mode, now, limit, offset) as Post[];
}

export function getUserPostsToday(userId: string): Post[] {
  const database = getDb();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const stmt = database.prepare(`
    SELECT * FROM posts
    WHERE user_id = ? AND created_at >= ?
    ORDER BY created_at DESC
  `);
  return stmt.all(userId, today.toISOString()) as Post[];
}

export function deletePost(id: string, userId: string): boolean {
  const database = getDb();
  const stmt = database.prepare("DELETE FROM posts WHERE id = ? AND user_id = ?");
  const result = stmt.run(id, userId);
  return result.changes > 0;
}

// ============ Post Like Functions ============

export function createPostLike(like: PostLike): void {
  const database = getDb();
  const stmt = database.prepare(`
    INSERT INTO post_likes (id, post_id, user_id, created_at)
    VALUES (?, ?, ?, ?)
  `);
  stmt.run(like.id, like.post_id, like.user_id, like.created_at);
}

export function getPostLike(postId: string, userId: string): PostLike | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM post_likes WHERE post_id = ? AND user_id = ?");
  return (stmt.get(postId, userId) as PostLike) || null;
}

export function getPostLikeCount(postId: string): number {
  const database = getDb();
  const stmt = database.prepare("SELECT COUNT(*) as count FROM post_likes WHERE post_id = ?");
  const result = stmt.get(postId) as { count: number };
  return result.count;
}

// ============ Daily Limit Functions ============

export function getDailyLimits(userId: string, date: string): DailyLimit {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM daily_limits WHERE user_id = ? AND date = ?");
  const result = stmt.get(userId, date) as DailyLimit | undefined;

  if (!result) {
    return { user_id: userId, date, post_count: 0, like_count: 0 };
  }
  return result;
}

export function incrementPostCount(userId: string, date: string): number {
  const database = getDb();

  const upsert = database.prepare(`
    INSERT INTO daily_limits (user_id, date, post_count, like_count)
    VALUES (?, ?, 1, 0)
    ON CONFLICT(user_id, date) DO UPDATE SET post_count = post_count + 1
  `);
  upsert.run(userId, date);

  const limits = getDailyLimits(userId, date);
  return limits.post_count;
}

export function incrementLikeCount(userId: string, date: string): number {
  const database = getDb();

  const upsert = database.prepare(`
    INSERT INTO daily_limits (user_id, date, post_count, like_count)
    VALUES (?, ?, 0, 1)
    ON CONFLICT(user_id, date) DO UPDATE SET like_count = like_count + 1
  `);
  upsert.run(userId, date);

  const limits = getDailyLimits(userId, date);
  return limits.like_count;
}

// ============ Swipe Functions ============

export function createSwipe(swipe: Swipe): void {
  const database = getDb();
  const stmt = database.prepare(`
    INSERT INTO swipes (id, swiper_id, swiped_id, action, mode, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run(swipe.id, swipe.swiper_id, swipe.swiped_id, swipe.action, swipe.mode, swipe.created_at);
}

export function getSwipe(swiperId: string, swipedId: string, mode: Mode): Swipe | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM swipes WHERE swiper_id = ? AND swiped_id = ? AND mode = ?");
  return (stmt.get(swiperId, swipedId, mode) as Swipe) || null;
}

export function checkMutualLike(userId1: string, userId2: string, mode: Mode): boolean {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT COUNT(*) as count FROM swipes
    WHERE mode = ? AND action = 'like'
    AND ((swiper_id = ? AND swiped_id = ?) OR (swiper_id = ? AND swiped_id = ?))
  `);
  const result = stmt.get(mode, userId1, userId2, userId2, userId1) as { count: number };
  return result.count >= 2;
}

// ============ Match Functions ============

const MATCH_EXPIRY_HOURS = 12;

export function createMatch(match: Omit<Match, "status" | "scheduled_call_at" | "call_completed_at" | "expires_at">): Match {
  const database = getDb();
  const now = new Date(match.created_at);
  const expiresAt = new Date(now.getTime() + MATCH_EXPIRY_HOURS * 60 * 60 * 1000);

  const stmt = database.prepare(`
    INSERT INTO matches (id, user1_id, user2_id, mode, status, scheduled_call_at, call_completed_at, expires_at, created_at)
    VALUES (?, ?, ?, ?, 'pending', NULL, NULL, ?, ?)
  `);
  stmt.run(match.id, match.user1_id, match.user2_id, match.mode, expiresAt.toISOString(), match.created_at);

  return {
    ...match,
    status: "pending",
    scheduled_call_at: null,
    call_completed_at: null,
    expires_at: expiresAt.toISOString(),
  };
}

export function getMatchById(id: string): Match | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM matches WHERE id = ?");
  return (stmt.get(id) as Match) || null;
}

export function getUserMatches(userId: string, mode?: Mode): Match[] {
  const database = getDb();

  if (mode) {
    const stmt = database.prepare(`
      SELECT * FROM matches
      WHERE (user1_id = ? OR user2_id = ?) AND mode = ?
      ORDER BY created_at DESC
    `);
    return stmt.all(userId, userId, mode) as Match[];
  }

  const stmt = database.prepare(`
    SELECT * FROM matches
    WHERE user1_id = ? OR user2_id = ?
    ORDER BY created_at DESC
  `);
  return stmt.all(userId, userId) as Match[];
}

export function deleteMatch(id: string, userId: string): boolean {
  const database = getDb();
  const stmt = database.prepare("DELETE FROM matches WHERE id = ? AND (user1_id = ? OR user2_id = ?)");
  const result = stmt.run(id, userId, userId);
  return result.changes > 0;
}

export function scheduleMatchCall(matchId: string, userId: string, scheduledAt: string): Match | null {
  const database = getDb();
  const match = getMatchById(matchId);

  if (!match) return null;
  if (match.user1_id !== userId && match.user2_id !== userId) return null;
  if (match.status !== "pending") return null;

  // Validate scheduled time is within 12 hours from now
  const scheduledDate = new Date(scheduledAt);
  const now = new Date();
  const maxTime = new Date(now.getTime() + 12 * 60 * 60 * 1000);

  if (scheduledDate < now || scheduledDate > maxTime) {
    return null;
  }

  const stmt = database.prepare(`
    UPDATE matches SET status = 'scheduled', scheduled_call_at = ? WHERE id = ?
  `);
  stmt.run(scheduledAt, matchId);

  return getMatchById(matchId);
}

export function completeMatchCall(matchId: string): Match | null {
  const database = getDb();
  const match = getMatchById(matchId);

  if (!match) return null;
  if (match.status !== "scheduled") return null;

  const stmt = database.prepare(`
    UPDATE matches SET status = 'completed', call_completed_at = ? WHERE id = ?
  `);
  stmt.run(new Date().toISOString(), matchId);

  return getMatchById(matchId);
}

export function expireOldMatches(): number {
  const database = getDb();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    UPDATE matches SET status = 'expired'
    WHERE status = 'pending' AND expires_at < ?
  `);
  const result = stmt.run(now);

  return result.changes;
}

export function getActiveMatches(userId: string, mode?: Mode): Match[] {
  const database = getDb();

  if (mode) {
    const stmt = database.prepare(`
      SELECT * FROM matches
      WHERE (user1_id = ? OR user2_id = ?) AND mode = ? AND status IN ('pending', 'scheduled')
      ORDER BY created_at DESC
    `);
    return stmt.all(userId, userId, mode) as Match[];
  }

  const stmt = database.prepare(`
    SELECT * FROM matches
    WHERE (user1_id = ? OR user2_id = ?) AND status IN ('pending', 'scheduled')
    ORDER BY created_at DESC
  `);
  return stmt.all(userId, userId) as Match[];
}

export function getMatchTimeRemaining(match: Match): number {
  if (match.status !== "pending") return 0;
  const expires = new Date(match.expires_at).getTime();
  const now = Date.now();
  return Math.max(0, expires - now);
}

// ============ Discovery Functions ============

export function getDiscoveryProfiles(userId: string, mode: Mode, gender: Gender, limit: number = 20): User[] {
  const database = getDb();

  const targetGender = mode === "dating" ? (gender === "male" ? "female" : "male") : gender;

  const stmt = database.prepare(`
    SELECT u.* FROM users u
    WHERE u.id != ?
    AND u.mode = ?
    AND u.gender = ?
    AND u.status = 'active'
    AND NOT EXISTS (
      SELECT 1 FROM swipes s
      WHERE s.swiper_id = ? AND s.swiped_id = u.id AND s.mode = ?
    )
    AND NOT EXISTS (
      SELECT 1 FROM matches m
      WHERE (m.user1_id = ? AND m.user2_id = u.id) OR (m.user1_id = u.id AND m.user2_id = ?)
    )
    ORDER BY RANDOM()
    LIMIT ?
  `);

  return stmt.all(userId, mode, targetGender, userId, mode, userId, userId, limit) as User[];
}

// ============ Video Upload Functions ============

export function createVideoUpload(upload: Omit<VideoUpload, "created_at" | "updated_at">): VideoUpload {
  const database = getDb();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO video_uploads (id, user_id, s3_key, status, file_size, duration_seconds, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(upload.id, upload.user_id, upload.s3_key, upload.status, upload.file_size, upload.duration_seconds, now, now);

  return { ...upload, created_at: now, updated_at: now };
}

export function getVideoUpload(id: string): VideoUpload | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM video_uploads WHERE id = ?");
  return (stmt.get(id) as VideoUpload) || null;
}

export function updateVideoUpload(id: string, updates: Partial<Omit<VideoUpload, "id" | "created_at">>): VideoUpload | null {
  const database = getDb();
  const upload = getVideoUpload(id);
  if (!upload) return null;

  const fields: string[] = [];
  const values: any[] = [];

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      fields.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (fields.length === 0) return upload;

  fields.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(id);

  const stmt = database.prepare(`UPDATE video_uploads SET ${fields.join(", ")} WHERE id = ?`);
  stmt.run(...values);

  return getVideoUpload(id);
}

// ============ Admin Functions ============

export function getAllUsersWaitlist(mode?: Mode): UserWaitlist[] {
  const database = getDb();

  if (mode) {
    const stmt = database.prepare("SELECT * FROM user_waitlist WHERE mode = ? ORDER BY position ASC");
    return stmt.all(mode) as UserWaitlist[];
  }

  const stmt = database.prepare("SELECT * FROM user_waitlist ORDER BY mode, position ASC");
  return stmt.all() as UserWaitlist[];
}

export function activateUser(userId: string): boolean {
  const user = getUserById(userId);
  if (!user || user.status !== "waitlisted") return false;

  updateUser(userId, { status: "active" });
  removeFromUserWaitlist(userId);
  incrementGenderCounter(user.mode, user.gender);

  return true;
}

// ============ Vouch Functions ============

const VOUCH_EXPIRY_DAYS = 30;
const MAX_VOUCHES_PER_MONTH = 2;
const VOUCH_BONUS_POINTS = 10;
const VOUCH_PENALTY_POINTS = 15;

export function createVouch(vouch: Omit<Vouch, "status" | "expires_at" | "revoked_at" | "revoke_reason">): Vouch {
  const database = getDb();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + VOUCH_EXPIRY_DAYS);

  const stmt = database.prepare(`
    INSERT INTO vouches (id, voucher_id, vouchee_id, status, voucher_score_at_time, vouchee_score_at_time, created_at, expires_at, revoked_at, revoke_reason)
    VALUES (?, ?, ?, 'active', ?, ?, ?, ?, NULL, NULL)
  `);
  stmt.run(
    vouch.id,
    vouch.voucher_id,
    vouch.vouchee_id,
    vouch.voucher_score_at_time,
    vouch.vouchee_score_at_time,
    vouch.created_at,
    expiresAt.toISOString()
  );

  return {
    ...vouch,
    status: "active",
    expires_at: expiresAt.toISOString(),
    revoked_at: null,
    revoke_reason: null,
  };
}

export function getVouchById(id: string): Vouch | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM vouches WHERE id = ?");
  return (stmt.get(id) as Vouch) || null;
}

export function getActiveVouchForUser(voucheeId: string): Vouch | null {
  const database = getDb();
  const now = new Date().toISOString();
  const stmt = database.prepare(`
    SELECT * FROM vouches
    WHERE vouchee_id = ? AND status = 'active' AND expires_at > ?
    ORDER BY created_at DESC LIMIT 1
  `);
  return (stmt.get(voucheeId, now) as Vouch) || null;
}

export function getVouchesGivenThisMonth(voucherId: string): Vouch[] {
  const database = getDb();
  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const stmt = database.prepare(`
    SELECT * FROM vouches
    WHERE voucher_id = ? AND created_at >= ?
    ORDER BY created_at DESC
  `);
  return stmt.all(voucherId, firstOfMonth) as Vouch[];
}

export function getRemainingVouchesThisMonth(voucherId: string): number {
  const vouchesThisMonth = getVouchesGivenThisMonth(voucherId);
  return Math.max(0, MAX_VOUCHES_PER_MONTH - vouchesThisMonth.length);
}

export function getVouchesReceivedByUser(voucheeId: string): Vouch[] {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT * FROM vouches WHERE vouchee_id = ? ORDER BY created_at DESC
  `);
  return stmt.all(voucheeId) as Vouch[];
}

export function getVouchesGivenByUser(voucherId: string): Vouch[] {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT * FROM vouches WHERE voucher_id = ? ORDER BY created_at DESC
  `);
  return stmt.all(voucherId) as Vouch[];
}

export function revokeVouch(vouchId: string, reason: string): boolean {
  const database = getDb();
  const stmt = database.prepare(`
    UPDATE vouches SET status = 'revoked', revoked_at = ?, revoke_reason = ?
    WHERE id = ? AND status = 'active'
  `);
  const result = stmt.run(new Date().toISOString(), reason, vouchId);
  return result.changes > 0;
}

export function expireOldVouches(): number {
  const database = getDb();
  const now = new Date().toISOString();
  const stmt = database.prepare(`
    UPDATE vouches SET status = 'expired'
    WHERE status = 'active' AND expires_at < ?
  `);
  const result = stmt.run(now);
  return result.changes;
}

export function createVouchPenalty(penalty: VouchPenalty): void {
  const database = getDb();
  const stmt = database.prepare(`
    INSERT INTO vouch_penalties (id, voucher_id, vouchee_id, vouch_id, penalty_points, reason, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    penalty.id,
    penalty.voucher_id,
    penalty.vouchee_id,
    penalty.vouch_id,
    penalty.penalty_points,
    penalty.reason,
    penalty.created_at
  );
}

export function getVouchPenaltiesForUser(voucherId: string): VouchPenalty[] {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT * FROM vouch_penalties WHERE voucher_id = ? ORDER BY created_at DESC
  `);
  return stmt.all(voucherId) as VouchPenalty[];
}

export function getTotalPenaltyPoints(voucherId: string): number {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT COALESCE(SUM(penalty_points), 0) as total FROM vouch_penalties WHERE voucher_id = ?
  `);
  const result = stmt.get(voucherId) as { total: number };
  return result.total;
}

export function processVoucheePenalty(voucheeId: string, reason: string): number {
  const database = getDb();

  // Find all active vouches for this user
  const activeVouches = database.prepare(`
    SELECT * FROM vouches WHERE vouchee_id = ? AND status = 'active'
  `).all(voucheeId) as Vouch[];

  let penaltiesApplied = 0;

  for (const vouch of activeVouches) {
    // Revoke the vouch
    revokeVouch(vouch.id, `Vouchee ${reason}`);

    // Create penalty for voucher
    createVouchPenalty({
      id: crypto.randomUUID(),
      voucher_id: vouch.voucher_id,
      vouchee_id: voucheeId,
      vouch_id: vouch.id,
      penalty_points: VOUCH_PENALTY_POINTS,
      reason: `Referans verdiğiniz kullanıcı ${reason}`,
      created_at: new Date().toISOString(),
    });

    penaltiesApplied++;
  }

  return penaltiesApplied;
}

export function hasExistingVouch(voucherId: string, voucheeId: string): boolean {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT 1 FROM vouches WHERE voucher_id = ? AND vouchee_id = ? LIMIT 1
  `);
  return !!stmt.get(voucherId, voucheeId);
}

export { VOUCH_BONUS_POINTS, VOUCH_PENALTY_POINTS, MAX_VOUCHES_PER_MONTH };

// ============ Call Session Functions ============

export function createCallSession(matchId: string): CallSession {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO call_sessions (id, match_id, status, started_at, ended_at, duration_seconds, icebreaker_questions, created_at)
    VALUES (?, ?, 'pending', NULL, NULL, NULL, NULL, ?)
  `);
  stmt.run(id, matchId, now);

  return {
    id,
    match_id: matchId,
    status: "pending",
    started_at: null,
    ended_at: null,
    duration_seconds: null,
    icebreaker_questions: null,
    created_at: now,
  };
}

export function getCallSessionByMatch(matchId: string): CallSession | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM call_sessions WHERE match_id = ?");
  return (stmt.get(matchId) as CallSession) || null;
}

export function updateCallSession(matchId: string, updates: Partial<CallSession>): CallSession | null {
  const database = getDb();
  const session = getCallSessionByMatch(matchId);
  if (!session) return null;

  const fields: string[] = [];
  const values: any[] = [];

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined && key !== "id" && key !== "match_id" && key !== "created_at") {
      fields.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (fields.length === 0) return session;

  values.push(matchId);
  const stmt = database.prepare(`UPDATE call_sessions SET ${fields.join(", ")} WHERE match_id = ?`);
  stmt.run(...values);

  return getCallSessionByMatch(matchId);
}

export function startCallSession(matchId: string, icebreakerQuestions: string[]): CallSession | null {
  return updateCallSession(matchId, {
    status: "active",
    started_at: new Date().toISOString(),
    icebreaker_questions: JSON.stringify(icebreakerQuestions),
  });
}

export function endCallSession(matchId: string): CallSession | null {
  const session = getCallSessionByMatch(matchId);
  if (!session || !session.started_at) return null;

  const endedAt = new Date();
  const startedAt = new Date(session.started_at);
  const durationSeconds = Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000);

  return updateCallSession(matchId, {
    status: "completed",
    ended_at: endedAt.toISOString(),
    duration_seconds: durationSeconds,
  });
}

// ============ Match Verdict Functions ============

export function submitVerdict(matchId: string, userId: string, verdict: VerdictType): MatchVerdict {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO match_verdicts (id, match_id, user_id, verdict, created_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(match_id, user_id) DO UPDATE SET verdict = ?, created_at = ?
  `);
  stmt.run(id, matchId, userId, verdict, now, verdict, now);

  return { id, match_id: matchId, user_id: userId, verdict, created_at: now };
}

export function getVerdicts(matchId: string): MatchVerdict[] {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM match_verdicts WHERE match_id = ?");
  return stmt.all(matchId) as MatchVerdict[];
}

export function getUserVerdict(matchId: string, userId: string): MatchVerdict | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM match_verdicts WHERE match_id = ? AND user_id = ?");
  return (stmt.get(matchId, userId) as MatchVerdict) || null;
}

export function checkMutualAccept(matchId: string): boolean {
  const verdicts = getVerdicts(matchId);
  if (verdicts.length !== 2) return false;
  return verdicts.every(v => v.verdict === "accept");
}

// ============ Conversation Functions ============

// 5 day (120 hour) deadline for physical meetup after DM opens
const PHYSICAL_MEETUP_DEADLINE_HOURS = 120;

export function createConversation(matchId: string, user1Id: string, user2Id: string): Conversation {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date();
  const deadline = new Date(now.getTime() + PHYSICAL_MEETUP_DEADLINE_HOURS * 60 * 60 * 1000);

  const stmt = database.prepare(`
    INSERT INTO conversations (id, match_id, user1_id, user2_id, status, physical_meetup_deadline, created_at)
    VALUES (?, ?, ?, ?, 'active', ?, ?)
  `);
  stmt.run(id, matchId, user1Id, user2Id, deadline.toISOString(), now.toISOString());

  return {
    id,
    match_id: matchId,
    user1_id: user1Id,
    user2_id: user2Id,
    status: "active",
    physical_meetup_deadline: deadline.toISOString(),
    created_at: now.toISOString(),
  };
}

export { PHYSICAL_MEETUP_DEADLINE_HOURS };

export function getConversationByMatch(matchId: string): Conversation | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM conversations WHERE match_id = ?");
  return (stmt.get(matchId) as Conversation) || null;
}

export function getUserConversations(userId: string): Conversation[] {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT * FROM conversations
    WHERE (user1_id = ? OR user2_id = ?) AND status = 'active'
    ORDER BY created_at DESC
  `);
  return stmt.all(userId, userId) as Conversation[];
}

export function getConversationById(id: string): Conversation | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM conversations WHERE id = ?");
  return (stmt.get(id) as Conversation) || null;
}

// ============ Message Functions ============

export function createMessage(conversationId: string, senderId: string, content: string): Message {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO messages (id, conversation_id, sender_id, content, read_at, created_at)
    VALUES (?, ?, ?, ?, NULL, ?)
  `);
  stmt.run(id, conversationId, senderId, content, now);

  return {
    id,
    conversation_id: conversationId,
    sender_id: senderId,
    content,
    read_at: null,
    created_at: now,
  };
}

export function getConversationMessages(conversationId: string, limit: number = 50, offset: number = 0): Message[] {
  const database = getDb();
  const stmt = database.prepare(`
    SELECT * FROM messages
    WHERE conversation_id = ?
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `);
  return stmt.all(conversationId, limit, offset) as Message[];
}

export function markMessagesAsRead(conversationId: string, userId: string): number {
  const database = getDb();
  const now = new Date().toISOString();
  const stmt = database.prepare(`
    UPDATE messages SET read_at = ?
    WHERE conversation_id = ? AND sender_id != ? AND read_at IS NULL
  `);
  const result = stmt.run(now, conversationId, userId);
  return result.changes;
}

// ============ Meetup Check-in Functions ============

const CHECKIN_PROXIMITY_METERS = 50;
const CHECKIN_EXPIRY_MINUTES = 30;

export function createMeetupCheckin(matchId: string, userId: string, latitude: number, longitude: number): MeetupCheckin {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  // Upsert - update if exists
  const stmt = database.prepare(`
    INSERT INTO meetup_checkins (id, match_id, user_id, latitude, longitude, checked_in_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(match_id, user_id) DO UPDATE SET latitude = ?, longitude = ?, checked_in_at = ?
  `);
  stmt.run(id, matchId, userId, latitude, longitude, now, latitude, longitude, now);

  return {
    id,
    match_id: matchId,
    user_id: userId,
    latitude,
    longitude,
    checked_in_at: now,
  };
}

export function getMeetupCheckins(matchId: string): MeetupCheckin[] {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM meetup_checkins WHERE match_id = ?");
  return stmt.all(matchId) as MeetupCheckin[];
}

export function getPhysicalMeetup(matchId: string): PhysicalMeetup | null {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM physical_meetups WHERE match_id = ?");
  return (stmt.get(matchId) as PhysicalMeetup) || null;
}

export function createPhysicalMeetup(matchId: string, latitude: number, longitude: number): PhysicalMeetup {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO physical_meetups (id, match_id, completed_at, location_lat, location_lng)
    VALUES (?, ?, ?, ?, ?)
  `);
  stmt.run(id, matchId, now, latitude, longitude);

  return {
    id,
    match_id: matchId,
    completed_at: now,
    location_lat: latitude,
    location_lng: longitude,
  };
}

/**
 * Calculate distance between two GPS coordinates in meters (Haversine formula)
 */
export function calculateDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000; // Earth's radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Check if two check-ins are within proximity and not expired
 */
export function checkProximityAndComplete(matchId: string): PhysicalMeetup | null {
  const checkins = getMeetupCheckins(matchId);
  if (checkins.length !== 2) return null;

  const now = new Date();
  const expiryTime = CHECKIN_EXPIRY_MINUTES * 60 * 1000;

  // Check if both check-ins are recent
  for (const checkin of checkins) {
    const checkinTime = new Date(checkin.checked_in_at);
    if (now.getTime() - checkinTime.getTime() > expiryTime) {
      return null; // Expired
    }
  }

  // Calculate distance
  const distance = calculateDistanceMeters(
    checkins[0].latitude, checkins[0].longitude,
    checkins[1].latitude, checkins[1].longitude
  );

  if (distance <= CHECKIN_PROXIMITY_METERS) {
    // Already completed?
    const existing = getPhysicalMeetup(matchId);
    if (existing) return existing;

    // Calculate midpoint for meetup location
    const midLat = (checkins[0].latitude + checkins[1].latitude) / 2;
    const midLng = (checkins[0].longitude + checkins[1].longitude) / 2;

    return createPhysicalMeetup(matchId, midLat, midLng);
  }

  return null;
}

export { CHECKIN_PROXIMITY_METERS, CHECKIN_EXPIRY_MINUTES };

// ============ Discipline Functions ============

// Discipline constants
const EXCESSIVE_SELECTIVITY_THRESHOLD = 2; // 2 rejects allowed, 3rd triggers penalty
const EXCESSIVE_SELECTIVITY_SUSPENSION_DAYS = 7;
const PASS_SUSPENSION_THRESHOLD = 2; // 2nd pass triggers 30-day suspension
const PASS_SUSPENSION_DAYS = 30;
const MEETUP_NO_SHOW_SCORE_PENALTY_PERCENT = 20;

export function createDisciplineEvent(event: Omit<DisciplineEvent, "id" | "created_at">): DisciplineEvent {
  const database = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = database.prepare(`
    INSERT INTO discipline_events (id, user_id, event_type, details, penalty_applied, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(id, event.user_id, event.event_type, event.details, event.penalty_applied, now, event.expires_at);

  return { ...event, id, created_at: now };
}

export function getDisciplineEvents(userId: string): DisciplineEvent[] {
  const database = getDb();
  const stmt = database.prepare("SELECT * FROM discipline_events WHERE user_id = ? ORDER BY created_at DESC");
  return stmt.all(userId) as DisciplineEvent[];
}

/**
 * Increment consecutive rejects and check for excessive selectivity
 * Returns true if user should be penalized
 */
export function incrementConsecutiveRejects(userId: string): { penalized: boolean; rejectCount: number; suspendedUntil?: string } {
  const database = getDb();
  const user = getUserById(userId);
  if (!user) return { penalized: false, rejectCount: 0 };

  const newRejectCount = user.consecutive_rejects + 1;

  if (newRejectCount > EXCESSIVE_SELECTIVITY_THRESHOLD) {
    // Apply excessive selectivity penalty
    const suspendedUntil = new Date();
    suspendedUntil.setDate(suspendedUntil.getDate() + EXCESSIVE_SELECTIVITY_SUSPENSION_DAYS);

    // Suspend user and reset counter
    const stmt = database.prepare(`
      UPDATE users SET
        consecutive_rejects = 0,
        status = 'suspended',
        suspended_until = ?,
        updated_at = ?
      WHERE id = ?
    `);
    stmt.run(suspendedUntil.toISOString(), new Date().toISOString(), userId);

    // Log discipline event
    createDisciplineEvent({
      user_id: userId,
      event_type: "excessive_selectivity",
      details: `Üst üste ${newRejectCount} red. Aşırı seçicilik cezası uygulandı.`,
      penalty_applied: `${EXCESSIVE_SELECTIVITY_SUSPENSION_DAYS} gün askıya alma`,
      expires_at: suspendedUntil.toISOString(),
    });

    return { penalized: true, rejectCount: newRejectCount, suspendedUntil: suspendedUntil.toISOString() };
  }

  // Just increment counter
  const stmt = database.prepare("UPDATE users SET consecutive_rejects = ?, updated_at = ? WHERE id = ?");
  stmt.run(newRejectCount, new Date().toISOString(), userId);

  return { penalized: false, rejectCount: newRejectCount };
}

/**
 * Reset consecutive rejects (called when user accepts)
 */
export function resetConsecutiveRejects(userId: string): void {
  const database = getDb();
  const stmt = database.prepare("UPDATE users SET consecutive_rejects = 0, updated_at = ? WHERE id = ?");
  stmt.run(new Date().toISOString(), userId);
}

/**
 * Increment pass count and check for pass suspension
 * Returns true if user should be suspended
 */
export function incrementPassCount(userId: string): { suspended: boolean; passCount: number; suspendedUntil?: string } {
  const database = getDb();
  const user = getUserById(userId);
  if (!user) return { suspended: false, passCount: 0 };

  const newPassCount = user.scheduled_pass_count + 1;

  if (newPassCount >= PASS_SUSPENSION_THRESHOLD) {
    // Apply 30-day suspension
    const suspendedUntil = new Date();
    suspendedUntil.setDate(suspendedUntil.getDate() + PASS_SUSPENSION_DAYS);

    const stmt = database.prepare(`
      UPDATE users SET
        scheduled_pass_count = 0,
        status = 'suspended',
        suspended_until = ?,
        updated_at = ?
      WHERE id = ?
    `);
    stmt.run(suspendedUntil.toISOString(), new Date().toISOString(), userId);

    // Log discipline event
    createDisciplineEvent({
      user_id: userId,
      event_type: "pass_suspension",
      details: `${newPassCount}. kez randevuyu pas geçti. 30 gün askıya alındı.`,
      penalty_applied: `${PASS_SUSPENSION_DAYS} gün askıya alma`,
      expires_at: suspendedUntil.toISOString(),
    });

    return { suspended: true, passCount: newPassCount, suspendedUntil: suspendedUntil.toISOString() };
  }

  // Just increment counter
  const stmt = database.prepare("UPDATE users SET scheduled_pass_count = ?, updated_at = ? WHERE id = ?");
  stmt.run(newPassCount, new Date().toISOString(), userId);

  return { suspended: false, passCount: newPassCount };
}

/**
 * Apply no-show penalty for expired meetup deadline
 */
export function applyMeetupNoShowPenalty(userId: string, matchId: string): void {
  createDisciplineEvent({
    user_id: userId,
    event_type: "meetup_no_show",
    details: `Match ${matchId} için 5 gün içinde fiziksel buluşma yapılmadı.`,
    penalty_applied: `Elite Score %${MEETUP_NO_SHOW_SCORE_PENALTY_PERCENT} düşürüldü`,
    expires_at: null,
  });
}

/**
 * Get conversations with expired meetup deadlines
 */
export function getExpiredMeetupConversations(): Conversation[] {
  const database = getDb();
  const now = new Date().toISOString();
  const stmt = database.prepare(`
    SELECT c.* FROM conversations c
    LEFT JOIN physical_meetups pm ON c.match_id = pm.match_id
    WHERE c.status = 'active'
    AND c.physical_meetup_deadline < ?
    AND pm.id IS NULL
  `);
  return stmt.all(now) as Conversation[];
}

/**
 * Expire conversation due to no meetup
 */
export function expireConversationNoMeetup(conversationId: string): void {
  const database = getDb();
  const stmt = database.prepare("UPDATE conversations SET status = 'expired_no_meetup' WHERE id = ?");
  stmt.run(conversationId);
}

/**
 * Check if user suspension has expired and reactivate
 */
export function checkAndReactivateSuspendedUser(userId: string): boolean {
  const database = getDb();
  const user = getUserById(userId);
  if (!user || user.status !== "suspended" || !user.suspended_until) return false;

  const suspendedUntil = new Date(user.suspended_until);
  if (new Date() >= suspendedUntil) {
    const stmt = database.prepare("UPDATE users SET status = 'active', suspended_until = NULL, updated_at = ? WHERE id = ?");
    stmt.run(new Date().toISOString(), userId);
    return true;
  }

  return false;
}

/**
 * Get remaining suspension time in hours
 */
export function getSuspensionRemainingHours(userId: string): number {
  const user = getUserById(userId);
  if (!user || !user.suspended_until) return 0;

  const suspendedUntil = new Date(user.suspended_until);
  const now = new Date();
  const remainingMs = suspendedUntil.getTime() - now.getTime();

  return Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60)));
}

export {
  EXCESSIVE_SELECTIVITY_THRESHOLD,
  EXCESSIVE_SELECTIVITY_SUSPENSION_DAYS,
  PASS_SUSPENSION_THRESHOLD,
  PASS_SUSPENSION_DAYS,
  MEETUP_NO_SHOW_SCORE_PENALTY_PERCENT,
};

/**
 * Close database connection (for graceful shutdown)
 */
export function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}
