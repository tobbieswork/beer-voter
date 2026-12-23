import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { supabase } from './client.js';
import { DBEvent, DBOption, DBVote, DBComment, DBUser, DatabaseSchema } from './types.js';
import { verifyPinToken } from '../utils/jwt.js';
import { encryptPin, isEncryptedPin } from '../utils/pinVault.js';
import { runMigration } from './migration.js';
import { EventDetailPayload } from './adapters/StorageAdapter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// DB_FILE cho phép test E2E dùng file DB riêng, không ghi đè server/db.json
const DB_PATH = process.env.DB_FILE
  ? path.resolve(process.env.DB_FILE)
  : path.join(__dirname, '..', 'db.json');

// Cache dữ liệu trong bộ nhớ
export let cacheDB: DatabaseSchema = {
  events: [],
  options: [],
  votes: [],
  comments: [],
  users: [],
};
let _isLoaded = false;

// Promise báo DB đã nạp xong; reject nếu initDB lỗi (để /api trả 503 thay vì treo mãi)
let _resolveReady: () => void = () => {};
let _rejectReady: (err: unknown) => void = () => {};
const _readyPromise = new Promise<void>((resolve, reject) => {
  _resolveReady = resolve;
  _rejectReady = reject;
});
// Tránh unhandledRejection khi chưa ai chờ
_readyPromise.catch(() => {});

export const isDBReady = (): boolean => _isLoaded;
export const waitForDB = (): Promise<void> => (_isLoaded ? Promise.resolve() : _readyPromise);

// Nơi dữ liệu thực sự được lưu, để /api/ping báo ra (tránh lặng lẽ chạy bằng file cục bộ)
export type StorageMode = 'loading' | 'supabase' | 'local' | 'local-fallback';
let _storageMode: StorageMode = 'loading';
export const getStorageMode = (): StorageMode => _storageMode;

// ================= BỘ CHUYỂN ĐỔI KIỂU DỮ LIỆU (Mappers) =================

export interface RowEvent {
  id: string;
  title: string;
  creator_id: string;
  creator_name: string;
  creator_nickname?: string | null;
  creator_real_name?: string | null;
  creator_username?: string | null;
  creator_token?: string | null;
  party_pin?: string | null;
  party_pin_hash?: string | null;
  status: string;
  created_at: string;
  locked_at?: string | null;
  final_date_time?: string | null;
  final_location?: string | null;
  final_beer_style?: string | null;
}

export interface RowOption {
  id: string;
  event_id: string;
  type: string;
  value: string;
  creator_id: string;
  creator_name: string;
  creator_nickname?: string | null;
  creator_real_name?: string | null;
  creator_username?: string | null;
  created_at: string;
}

export interface RowVote {
  id: string;
  event_id: string;
  option_id: string;
  user_id: string;
  user_name: string;
  user_nickname?: string | null;
  user_real_name?: string | null;
  user_email?: string | null;
  created_at: string;
}

export interface RowComment {
  id: string;
  event_id: string;
  user_id: string;
  user_name: string;
  user_role?: string | null;
  content: string;
  user_nickname?: string | null;
  user_real_name?: string | null;
  user_email?: string | null;
  created_at: string;
}

export interface RowUser {
  id: string;
  auth_method: string;
  username: string;
  nickname: string;
  real_name: string;
  password_hash?: string | null;
  google_id?: string | null;
  github_id?: string | null;
  email?: string | null;
  avatar?: string | null;
  role?: string | null;
  created_at: string;
}

export function toDbEvent(e: DBEvent) {
  return {
    id: e.id,
    title: e.title,
    creator_id: e.creatorId,
    creator_name: e.creatorName,
    creator_nickname: e.creatorNickname || null,
    creator_real_name: e.creatorRealName || null,
    creator_username: e.creatorUsername || null,
    party_pin: e.partyPin || null,
    party_pin_hash: e.partyPinHash || null,
    status: e.status,
    created_at: e.createdAt,
    locked_at: e.lockedAt || null,
    final_date_time: e.finalDateTime || null,
    final_location: e.finalLocation || null,
    final_beer_style: e.finalBeerStyle || null,
  };
}

export function fromDbEvent(r: RowEvent): DBEvent {
  return {
    id: r.id,
    title: r.title,
    creatorId: r.creator_id,
    creatorName: r.creator_name,
    creatorNickname: r.creator_nickname || undefined,
    creatorRealName: r.creator_real_name || undefined,
    creatorUsername: r.creator_username || undefined,
    partyPin: r.party_pin || undefined,
    partyPinHash: r.party_pin_hash || undefined,
    status: r.status as 'voting' | 'locked',
    createdAt: r.created_at,
    lockedAt: r.locked_at || null,
    finalDateTime: r.final_date_time || null,
    finalLocation: r.final_location || null,
    finalBeerStyle: r.final_beer_style || null,
  };
}

export function toDbOption(o: DBOption) {
  return {
    id: o.id,
    event_id: o.eventId,
    type: o.type,
    value: o.value,
    creator_id: o.creatorId,
    creator_name: o.creatorName,
    creator_nickname: o.creatorNickname || null,
    creator_real_name: o.creatorRealName || null,
    creator_username: o.creatorUsername || null,
    created_at: o.createdAt,
  };
}

export function fromDbOption(r: RowOption): DBOption {
  return {
    id: r.id,
    eventId: r.event_id,
    type: r.type as 'datetime' | 'location' | 'beer',
    value: r.value,
    creatorId: r.creator_id,
    creatorName: r.creator_name,
    creatorNickname: r.creator_nickname || undefined,
    creatorRealName: r.creator_real_name || undefined,
    creatorUsername: r.creator_username || undefined,
    createdAt: r.created_at,
  };
}

export function toDbVote(v: DBVote) {
  return {
    id: v.id,
    event_id: v.eventId,
    option_id: v.optionId,
    user_id: v.userId,
    user_name: v.userName,
    user_nickname: v.userNickname || null,
    user_real_name: v.userRealName || null,
    user_email: v.userEmail || null,
    created_at: v.createdAt,
  };
}

export function fromDbVote(r: RowVote): DBVote {
  return {
    id: r.id,
    eventId: r.event_id,
    optionId: r.option_id,
    userId: r.user_id,
    userName: r.user_name,
    userNickname: r.user_nickname || undefined,
    userRealName: r.user_real_name || undefined,
    userEmail: r.user_email || undefined,
    createdAt: r.created_at,
  };
}

export function toDbComment(c: DBComment) {
  return {
    id: c.id,
    event_id: c.eventId,
    user_id: c.userId,
    user_name: c.userName,
    user_role: c.userRole || null,
    content: c.content,
    user_nickname: c.userNickname || null,
    user_real_name: c.userRealName || null,
    user_email: c.userEmail || null,
    created_at: c.createdAt,
  };
}

export function fromDbComment(r: RowComment): DBComment {
  return {
    id: r.id,
    eventId: r.event_id,
    userId: r.user_id,
    userName: r.user_name,
    userRole: r.user_role || undefined,
    content: r.content,
    userNickname: r.user_nickname || undefined,
    userRealName: r.user_real_name || undefined,
    userEmail: r.user_email || undefined,
    createdAt: r.created_at,
  };
}

export function toDbUser(u: DBUser) {
  return {
    id: u.id,
    auth_method: u.authMethod,
    username: u.username,
    nickname: u.nickname,
    real_name: u.realName,
    password_hash: u.passwordHash || null,
    google_id: u.googleId || null,
    github_id: u.githubId || null,
    email: u.email || null,
    avatar: u.avatar || null,
    role: u.role || null,
    created_at: u.createdAt,
  };
}

export function fromDbUser(r: RowUser): DBUser {
  return {
    id: r.id,
    authMethod: r.auth_method as 'guest' | 'google' | 'github',
    username: r.username,
    nickname: r.nickname,
    realName: r.real_name,
    passwordHash: r.password_hash || undefined,
    googleId: r.google_id || undefined,
    githubId: r.github_id || undefined,
    email: r.email || undefined,
    avatar: r.avatar || undefined,
    role: r.role || undefined,
    createdAt: r.created_at,
  };
}

// ================= ĐỒNG BỘ LOCAL FILE =================

function saveLocalDB(): void {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(cacheDB, null, 2), 'utf8');
  } catch (err) {
    console.error('❌ Lỗi đồng bộ dữ liệu xuống local JSON:', err);
  }
}

// ================= HÀM KHỞI TẠO VÀ DI CƯ =================

export async function initDB(): Promise<void> {
  try {
    await loadDB();
    _resolveReady();
  } catch (err) {
    _rejectReady(err);
    throw err;
  }
}

async function loadDB(): Promise<void> {
  if (supabase) {
    console.log('🌐 Đang tải dữ liệu quan hệ từ Supabase Cloud DB...');
    try {
      // 1. Chạy thử quy trình di cư dữ liệu từ bảng JSON cũ sang bảng quan hệ mới
      await runMigration();

      // 2. Lấy dữ liệu quan hệ mới
      const [eventsRes, optionsRes, votesRes, commentsRes, usersRes] = await Promise.all([
        supabase.from('events').select('*'),
        supabase.from('options').select('*'),
        supabase.from('votes').select('*'),
        supabase.from('comments').select('*'),
        supabase.from('users').select('*'),
      ]);

      if (eventsRes.error) throw eventsRes.error;
      if (optionsRes.error) throw optionsRes.error;
      if (votesRes.error) throw votesRes.error;
      if (commentsRes.error) throw commentsRes.error;
      if (usersRes.error) throw usersRes.error;

      cacheDB.events = (eventsRes.data || []).map(fromDbEvent);
      cacheDB.options = (optionsRes.data || []).map(fromDbOption);
      cacheDB.votes = (votesRes.data || []).map(fromDbVote);
      cacheDB.comments = (commentsRes.data || []).map(fromDbComment);
      cacheDB.users = (usersRes.data || []).map(fromDbUser);

      console.log(
        `✅ Đồng bộ thành công từ Supabase. Kèo: ${cacheDB.events.length}, Votes: ${cacheDB.votes.length}`
      );
      await migrateLegacyPins();
      _isLoaded = true;
      _storageMode = 'supabase';
      return;
    } catch (e) {
      console.error(
        '❌ Lỗi tải dữ liệu Supabase, tự động chuyển về Local File Fallback. Chi tiết:',
        e
      );
    }
  }

  console.log('📁 Đang tải dữ liệu ban đầu từ file local db.json...');
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(cacheDB, null, 2), 'utf8');
    } else {
      const data = fs.readFileSync(DB_PATH, 'utf8');
      cacheDB = JSON.parse(data) as DatabaseSchema;
      if (!cacheDB.users) cacheDB.users = [];
    }
    console.log(`✅ Đã tải thành công DB từ file local. Số lượng kèo: ${cacheDB.events.length}`);
  } catch (error) {
    console.error('❌ Lỗi đọc database file JSON:', error);
  }
  // Có cấu hình Supabase mà phải đọc file = đang chạy dự phòng, dữ liệu mới sẽ mất khi khởi động lại
  await migrateLegacyPins();
  _storageMode = supabase ? 'local-fallback' : 'local';
  _isLoaded = true;
}

// Di cư một lần: PIN rõ (6 số) còn sót từ bản cũ -> mã hoá tại chỗ. partyPinHash giữ nguyên nên
// kèo cũ vẫn mở khoá bình thường. Chạy lại không đổi gì. Trả về số kèo đã sửa.
export async function migrateLegacyPins(): Promise<number> {
  const legacy = cacheDB.events.filter((e) => e.partyPin && !isEncryptedPin(e.partyPin));
  for (const event of legacy) {
    event.partyPin = encryptPin(event.partyPin as string);
    if (supabase) {
      const { error } = await supabase
        .from('events')
        .update({ party_pin: event.partyPin })
        .eq('id', event.id);
      if (error) console.error('❌ Lỗi mã hoá PIN cũ trên Supabase:', error.message);
    }
  }
  if (legacy.length > 0) {
    if (!supabase) saveLocalDB();
    console.log(`🔐 Đã mã hoá ${legacy.length} PIN dạng rõ còn sót lại`);
  }
  return legacy.length;
}

// ================= HÀM TIỆN ÍCH READ & WRITE CƠ BẢN =================

export function readDB(): DatabaseSchema {
  return cacheDB;
}

// Giữ lại hàm tương thích ngược
export function writeDB(data: DatabaseSchema): void {
  cacheDB = data;
  if (!supabase) {
    saveLocalDB();
  }
}

// ================= HÀM MUTATIONS CHUYÊN DỤNG (Relational CRUD) =================

export async function insertEvent(event: DBEvent): Promise<void> {
  cacheDB.events.push(event);
  if (supabase) {
    const { error } = await supabase.from('events').insert(toDbEvent(event));
    if (error) console.error('❌ Lỗi insert event lên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

// Xoá kèo cùng options/votes/comments liên quan (cache trước, rồi lưu bền)
export async function deleteEvent(eventId: string): Promise<void> {
  cacheDB.events = cacheDB.events.filter((e) => e.id !== eventId);
  cacheDB.options = cacheDB.options.filter((o) => o.eventId !== eventId);
  cacheDB.votes = cacheDB.votes.filter((v) => v.eventId !== eventId);
  cacheDB.comments = cacheDB.comments.filter((c) => c.eventId !== eventId);
  if (supabase) {
    const { error } = await supabase.from('events').delete().eq('id', eventId);
    if (error) console.error('❌ Lỗi xóa event trên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

export async function insertOptions(options: DBOption[]): Promise<void> {
  cacheDB.options.push(...options);
  if (supabase) {
    const { error } = await supabase.from('options').insert(options.map(toDbOption));
    if (error) console.error('❌ Lỗi insert options lên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

export async function insertOption(option: DBOption): Promise<void> {
  cacheDB.options.push(option);
  if (supabase) {
    const { error } = await supabase.from('options').insert(toDbOption(option));
    if (error) console.error('❌ Lỗi insert option lên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

export async function insertVote(vote: DBVote): Promise<void> {
  cacheDB.votes.push(vote);
  if (supabase) {
    const { error } = await supabase.from('votes').insert(toDbVote(vote));
    if (error) console.error('❌ Lỗi insert vote lên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

export async function deleteVote(voteId: string): Promise<void> {
  cacheDB.votes = cacheDB.votes.filter((v) => v.id !== voteId);
  if (supabase) {
    const { error } = await supabase.from('votes').delete().eq('id', voteId);
    if (error) console.error('❌ Lỗi delete vote trên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

export async function insertComment(comment: DBComment): Promise<void> {
  cacheDB.comments.push(comment);
  if (supabase) {
    const { error } = await supabase.from('comments').insert(toDbComment(comment));
    if (error) console.error('❌ Lỗi insert comment lên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

export async function insertUser(user: DBUser): Promise<void> {
  if (!cacheDB.users) cacheDB.users = [];
  cacheDB.users.push(user);
  if (supabase) {
    const { error } = await supabase.from('users').insert(toDbUser(user));
    if (error) console.error('❌ Lỗi insert user lên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

export async function upsertUser(user: DBUser): Promise<void> {
  if (!cacheDB.users) cacheDB.users = [];
  const index = cacheDB.users.findIndex((u) => u.id === user.id);
  if (index !== -1) {
    cacheDB.users[index] = { ...cacheDB.users[index], ...user };
  } else {
    cacheDB.users.push(user);
  }

  if (supabase) {
    const dbUser = toDbUser(cacheDB.users.find((u) => u.id === user.id) || user);
    const { error } = await supabase.from('users').upsert(dbUser);
    if (error) console.error('❌ Lỗi upsert user lên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

export async function updateUser(userId: string, fields: Partial<DBUser>): Promise<void> {
  if (!cacheDB.users) cacheDB.users = [];
  const index = cacheDB.users.findIndex((u) => u.id === userId);
  if (index === -1) {
    console.warn(`[updateUser] User ${userId} not found for update`);
    return;
  }
  cacheDB.users[index] = { ...cacheDB.users[index], ...fields };

  if (supabase) {
    const dbUser = toDbUser(cacheDB.users[index]);
    const { error } = await supabase.from('users').upsert(dbUser);
    if (error) console.error('❌ Lỗi upsert user lên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

export async function updateEventStatus(
  eventId: string,
  fields: Partial<
    Pick<DBEvent, 'status' | 'lockedAt' | 'finalDateTime' | 'finalLocation' | 'finalBeerStyle'>
  >
): Promise<void> {
  cacheDB.events = cacheDB.events.map((e) => {
    if (e.id === eventId) {
      return { ...e, ...fields };
    }
    return e;
  });

  if (supabase) {
    const updateData: Partial<RowEvent> = {};
    if (fields.status !== undefined) updateData.status = fields.status;
    if (fields.lockedAt !== undefined) updateData.locked_at = fields.lockedAt;
    if (fields.finalDateTime !== undefined) updateData.final_date_time = fields.finalDateTime;
    if (fields.finalLocation !== undefined) updateData.final_location = fields.finalLocation;
    if (fields.finalBeerStyle !== undefined) updateData.final_beer_style = fields.finalBeerStyle;

    const { error } = await supabase.from('events').update(updateData).eq('id', eventId);
    if (error) console.error('❌ Lỗi update event status lên Supabase:', error.message);
  } else {
    saveLocalDB();
  }
}

// ================= TIỆN ÍCH DỮ LIỆU KÈO & MÃ PIN =================

export function sanitizeEvent(
  event: DBEvent
): Omit<DBEvent, 'partyPinHash' | 'partyPin'> & { hasPin: boolean } {
  const { partyPinHash: _p, partyPin: _pin, ...rest } = event;
  return { ...rest, hasPin: !!event.partyPinHash };
}

export function hashPin(pin: string): string {
  return createHash('sha256').update(String(pin)).digest('hex');
}

/**
 * Hàm so sánh chuỗi bảo mật chống tấn công theo thời gian (timing attacks)
 */
function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Băm mật khẩu người dùng với salt ngẫu nhiên sử dụng scrypt
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

/**
 * Xác thực mật khẩu người dùng (hỗ trợ hash scrypt mới và hash sha256 cũ)
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;

  if (storedHash.startsWith('scrypt:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [, salt, expectedHash] = parts;
    const computedHash = scryptSync(password, salt, 64).toString('hex');
    return safeEqualHex(computedHash, expectedHash);
  }

  // Tương thích ngược với định dạng sha256 cũ
  const legacyHash = createHash('sha256').update(String(password)).digest('hex');
  return safeEqualHex(legacyHash, storedHash);
}

export function isPinAuthorized(event: DBEvent | undefined, pinToken: string | undefined): boolean {
  if (!event || !event.partyPinHash) return true;
  if (!pinToken) return false;
  return verifyPinToken(pinToken, event.id);
}

export function getEventDetail(db: DatabaseSchema, eventId: string): EventDetailPayload | null {
  const event = db.events.find((e) => e.id === eventId);
  if (!event) return null;
  return {
    ...sanitizeEvent(event),
    options: db.options.filter((o) => o.eventId === eventId),
    votes: db.votes
      .filter((v) => v.eventId === eventId)
      .map(({ userEmail: _email, ...publicVote }) => publicVote),
    comments: db.comments
      .filter((c) => c.eventId === eventId)
      .map(({ userEmail: _email, ...publicComment }) => publicComment),
  };
}
