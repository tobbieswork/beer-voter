import { randomBytes } from 'crypto';

// Mã liên kết thiết bị dùng một lần, sống ngắn. Thay cho việc nhét cả tài khoản + token vào QR.
// Lưu trong bộ nhớ: Cloud Run chạy 1 instance (cloudbuild.yaml), mất khi khởi động lại là chấp nhận được.
export const DEVICE_LINK_TTL_MS = 3 * 60 * 1000;
const MAX_CODES = 1000;

interface Entry {
  userId: string;
  expiresAt: number;
}

const codes = new Map<string, Entry>();

function sweep(now: number) {
  for (const [code, entry] of codes) {
    if (entry.expiresAt <= now) codes.delete(code);
  }
}

export function createDeviceLinkCode(
  userId: string,
  now = Date.now()
): { code: string; expiresAt: number } {
  sweep(now);
  // Mỗi người chỉ giữ 1 mã còn hiệu lực: tạo mã mới thì mã cũ hết tác dụng
  for (const [code, entry] of codes) {
    if (entry.userId === userId) codes.delete(code);
  }
  if (codes.size >= MAX_CODES) {
    const oldest = codes.keys().next().value;
    if (oldest) codes.delete(oldest);
  }
  const code = randomBytes(18).toString('base64url');
  const expiresAt = now + DEVICE_LINK_TTL_MS;
  codes.set(code, { userId, expiresAt });
  return { code, expiresAt };
}

// Trả userId nếu mã hợp lệ; mã bị xoá ngay khi dùng (một lần)
export function redeemDeviceLinkCode(code: string, now = Date.now()): string | null {
  const entry = codes.get(code);
  if (!entry) return null;
  codes.delete(code);
  return entry.expiresAt > now ? entry.userId : null;
}
