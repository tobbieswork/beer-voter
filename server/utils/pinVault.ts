import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { deriveSecretKey } from './jwt.js';

// PIN của kèo chỉ lưu dạng mã hoá AES-256-GCM, khoá sinh từ JWT_SECRET.
// Định dạng: pin:v1:<iv>:<tag>:<data> (base64url). Đổi JWT_SECRET thì chủ kèo không xem lại được PIN,
// nhưng người tham gia vẫn mở khoá bình thường nhờ partyPinHash.
const PREFIX = 'pin:v1:';

export function isEncryptedPin(value: string): boolean {
  return value.startsWith(PREFIX);
}

export function encryptPin(pin: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', deriveSecretKey('party-pin'), iv);
  const data = Buffer.concat([cipher.update(pin, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('base64url')}:${tag.toString('base64url')}:${data.toString('base64url')}`;
}

// Trả undefined nếu chuỗi không hợp lệ, bị sửa, hoặc khoá đã đổi
export function decryptPin(stored: string): string | undefined {
  if (!isEncryptedPin(stored)) return undefined;
  const parts = stored.slice(PREFIX.length).split(':');
  if (parts.length !== 3) return undefined;
  try {
    const [iv, tag, data] = parts.map((p) => Buffer.from(p, 'base64url'));
    const decipher = createDecipheriv('aes-256-gcm', deriveSecretKey('party-pin'), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return undefined;
  }
}
