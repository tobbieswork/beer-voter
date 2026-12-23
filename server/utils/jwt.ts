/* global process */
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { DBUser } from '../db/types.js';

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.warn(
    '⚠️ [SECURITY WARNING] Biến môi trường JWT_SECRET chưa được thiết lập trong production! Vui lòng cung cấp JWT_SECRET để đảm bảo bảo mật và phiên người dùng ổn định.'
  );
}

// Use environment variable, fallback to random string for dev if not set
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

// Khoá phụ sinh từ JWT_SECRET cho từng mục đích (vd mã hoá PIN), không dùng thẳng secret
export function deriveSecretKey(purpose: string): Buffer {
  return crypto.createHmac('sha256', JWT_SECRET).update(purpose).digest();
}

export interface AuthTokenPayload {
  userId: string;
  authMethod: string;
  nickname: string;
  realName: string;
  username: string;
  email?: string;
  role?: string;
}

export function signAuthToken(user: DBUser): string {
  const payload: AuthTokenPayload = {
    userId: user.id,
    authMethod: user.authMethod,
    nickname: user.nickname,
    realName: user.realName,
    username: user.username,
    email: user.email,
    role: user.role,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    // Token PIN dùng chung secret nhưng không có userId; chỉ nhận token có userId hợp lệ
    if (typeof payload !== 'object' || payload === null) return null;
    const candidate = payload as Partial<AuthTokenPayload> & { purpose?: string };
    if (candidate.purpose === 'pin') return null;
    if (typeof candidate.userId !== 'string' || candidate.userId.length === 0) return null;
    return payload as AuthTokenPayload;
  } catch {
    return null;
  }
}

// Lấy người dùng từ header "Authorization: Bearer <token>"; token PIN không được tính
export function getAuthUserFromHeader(authHeader: string | undefined): AuthTokenPayload | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const payload = verifyAuthToken(authHeader.substring(7));
  return payload;
}

export interface PinTokenPayload {
  eventId: string;
  purpose: 'pin';
}

export function signPinToken(eventId: string): string {
  const payload: PinTokenPayload = {
    eventId,
    purpose: 'pin',
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

export function verifyPinToken(token: string, eventId: string): boolean {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as PinTokenPayload;
    return payload.purpose === 'pin' && payload.eventId === eventId;
  } catch {
    return false;
  }
}
