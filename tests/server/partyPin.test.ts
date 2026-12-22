import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import type { DBUser, DBEvent } from '../../server/db/types';

vi.mock('../../server/redis', () => ({
  publishDashboardUpdate: vi.fn(),
  publishEventDeleted: vi.fn(),
}));

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'beervote-pin-'));
process.env.DB_FILE = path.join(tmpDir, 'db.json');
process.env.JWT_SECRET = 'test-secret';

const creator: DBUser = {
  id: 'usr_creator',
  authMethod: 'guest',
  nickname: 'Chủ kèo',
  realName: 'Chủ Kèo',
  username: 'chu_keo',
  createdAt: new Date().toISOString(),
};
const other: DBUser = { ...creator, id: 'usr_other', username: 'khach', nickname: 'Khách' };

let server: Server;
let baseUrl = '';
let creatorToken = '';
let otherToken = '';
let store: typeof import('../../server/db/store');

async function createWithPin(pin: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${creatorToken}` },
    body: JSON.stringify({
      title: 'Kèo kín',
      dateOptions: ['19:00'],
      locationOptions: ['Quán A'],
      beerOptions: ['Bia hơi'],
      partyPin: pin,
    }),
  });
  expect(res.status).toBe(201);
  const body = (await res.json()) as Record<string, unknown>;
  // Phản hồi tạo kèo không được lộ PIN (rõ hay đã mã hoá)
  expect(body.partyPin).toBeUndefined();
  expect(body.partyPinHash).toBeUndefined();
  return body.id as string;
}

beforeAll(async () => {
  const jwt = await import('../../server/utils/jwt');
  store = await import('../../server/db/store');
  const { default: eventRoutes } = await import('../../server/routes/events');
  creatorToken = jwt.signAuthToken(creator);
  otherToken = jwt.signAuthToken(other);
  store.cacheDB.events = [];
  store.cacheDB.options = [];
  const app = express();
  app.use(express.json());
  app.use('/api/events', eventRoutes);
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('pinVault', () => {
  it('mã hoá rồi giải mã lại đúng PIN, mỗi lần ra chuỗi khác nhau', async () => {
    const vault = await import('../../server/utils/pinVault');
    const a = vault.encryptPin('123456');
    const b = vault.encryptPin('123456');
    expect(a).not.toContain('123456');
    expect(a).not.toBe(b);
    expect(vault.isEncryptedPin(a)).toBe(true);
    expect(vault.isEncryptedPin('123456')).toBe(false);
    expect(vault.decryptPin(a)).toBe('123456');
  });

  it('chuỗi hỏng hoặc rõ -> decryptPin trả undefined', async () => {
    const vault = await import('../../server/utils/pinVault');
    expect(vault.decryptPin('123456')).toBeUndefined();
    expect(vault.decryptPin('pin:v1:xx:yy:zz')).toBeUndefined();
    const good = vault.encryptPin('654321');
    expect(vault.decryptPin(good.slice(0, -2) + 'AA')).toBeUndefined();
  });
});

describe('PIN không lưu dạng rõ', () => {
  it('lưu bản mã hoá, file DB không chứa PIN rõ, vẫn mở khoá bằng hash', async () => {
    const id = await createWithPin('482915');
    const stored = store.cacheDB.events.find((e) => e.id === id) as DBEvent;
    expect(stored.partyPin).toBeDefined();
    expect(stored.partyPin).not.toBe('482915');
    expect(stored.partyPinHash).toBeDefined();
    expect(fs.readFileSync(process.env.DB_FILE as string, 'utf8')).not.toContain('482915');

    const ok = await fetch(`${baseUrl}/api/events/${id}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '482915' }),
    });
    expect(((await ok.json()) as { valid: boolean }).valid).toBe(true);
  });

  it('chủ kèo vẫn thấy partyPin (giải mã), người khác thì không', async () => {
    const id = await createWithPin('111222');
    const mine = await fetch(`${baseUrl}/api/events/${id}`, {
      headers: { Authorization: `Bearer ${creatorToken}` },
    });
    const mineBody = (await mine.json()) as { partyPin?: string };
    expect(mineBody.partyPin).toBe('111222');

    const verify = await fetch(`${baseUrl}/api/events/${id}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '111222' }),
    });
    const { pinToken } = (await verify.json()) as { pinToken: string };
    const theirs = await fetch(`${baseUrl}/api/events/${id}`, {
      headers: { Authorization: `Bearer ${otherToken}`, 'X-Pin-Token': pinToken },
    });
    const theirsBody = (await theirs.json()) as Record<string, unknown>;
    expect(theirsBody.partyPin).toBeUndefined();
    expect(JSON.stringify(theirsBody)).not.toContain('pin:v1');
  });
});

describe('di cư PIN rõ cũ', () => {
  it('mã hoá PIN rõ còn tồn đọng, giữ nguyên hash, chạy lại không đổi', async () => {
    const hash = store.hashPin('999000');
    const legacy: DBEvent = {
      id: 'legacy-1',
      title: 'Kèo cũ',
      creatorId: creator.id,
      creatorName: 'x',
      partyPin: '999000',
      partyPinHash: hash,
      status: 'voting',
      createdAt: new Date().toISOString(),
      lockedAt: null,
      finalDateTime: null,
      finalLocation: null,
      finalBeerStyle: null,
    };
    store.cacheDB.events.push(legacy);
    const changed = await store.migrateLegacyPins();
    expect(changed).toBe(1);
    expect(legacy.partyPin).not.toBe('999000');
    expect(legacy.partyPinHash).toBe(hash);
    expect(fs.readFileSync(process.env.DB_FILE as string, 'utf8')).not.toContain('999000');
    const before = legacy.partyPin;
    expect(await store.migrateLegacyPins()).toBe(0);
    expect(legacy.partyPin).toBe(before);

    const res = await fetch(`${baseUrl}/api/events/legacy-1`, {
      headers: { Authorization: `Bearer ${creatorToken}` },
    });
    expect(((await res.json()) as { partyPin?: string }).partyPin).toBe('999000');
  });
});
