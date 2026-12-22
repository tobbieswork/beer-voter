import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import type { DBUser } from '../../server/db/types';

// WebSocket server chưa khởi tạo trong test, nên chặn phần phát tin
vi.mock('../../server/redis', () => ({
  publishDashboardUpdate: vi.fn(),
  publishEventDeleted: vi.fn(),
}));

// Dùng file DB tạm để test không ghi vào server/db.json
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'beervote-create-'));
process.env.DB_FILE = path.join(tmpDir, 'db.json');
process.env.JWT_SECRET = 'test-secret';

const user: DBUser = {
  id: 'usr_real',
  authMethod: 'guest',
  nickname: 'Thật',
  realName: 'Người Thật',
  username: 'nguoi_that',
  createdAt: new Date().toISOString(),
};

let server: Server;
let baseUrl = '';
let userToken = '';
let pinToken = '';

async function post(body: unknown, token?: string): Promise<Response> {
  return fetch(`${baseUrl}/api/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

const validBody = {
  title: 'Kèo thử',
  dateOptions: ['19:00'],
  locationOptions: ['Quán A'],
  beerOptions: ['Bia hơi'],
};

beforeAll(async () => {
  const jwt = await import('../../server/utils/jwt');
  const store = await import('../../server/db/store');
  const { default: eventRoutes } = await import('../../server/routes/events');
  userToken = jwt.signAuthToken(user);
  pinToken = jwt.signPinToken('some-event');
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

describe('POST /api/events cần đăng nhập', () => {
  it('không có token -> 401 và không tạo kèo', async () => {
    const res = await post({ ...validBody, creatorId: 'usr_real', creatorName: 'x' });
    expect(res.status).toBe(401);
    const list = (await (await fetch(`${baseUrl}/api/events`)).json()) as unknown[];
    expect(list).toHaveLength(0);
  });

  it('token sai -> 401', async () => {
    const res = await post(validBody, 'khong.phai.token');
    expect(res.status).toBe(401);
  });

  it('token PIN (không phải token đăng nhập) -> 401', async () => {
    const res = await post(validBody, pinToken);
    expect(res.status).toBe(401);
  });

  it('người tạo lấy từ token, bỏ qua creatorId trong body', async () => {
    const res = await post(
      {
        ...validBody,
        creatorId: 'usr_victim',
        creatorName: 'Nạn nhân',
        creatorNickname: 'Nạn nhân',
        creatorRealName: 'Giả mạo',
        creatorUsername: 'victim',
      },
      userToken
    );
    expect(res.status).toBe(201);
    const created = (await res.json()) as {
      id: string;
      creatorId: string;
      creatorNickname: string;
      creatorUsername: string;
    };
    expect(created.creatorId).toBe('usr_real');
    expect(created.creatorNickname).toBe('Thật');
    expect(created.creatorUsername).toBe('nguoi_that');

    const detail = await fetch(`${baseUrl}/api/events/${created.id}`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const body = (await detail.json()) as { options: { creatorId: string }[] };
    expect(body.options.length).toBeGreaterThan(0);
    expect(body.options.every((o) => o.creatorId === 'usr_real')).toBe(true);
  });

  it('thiếu tên kèo -> 400 dù đã đăng nhập', async () => {
    const res = await post({ ...validBody, title: '' }, userToken);
    expect(res.status).toBe(400);
  });
});

describe('POST /api/events kiểm tra mốc giờ (K-14)', () => {
  it('nhận giờ datetime-local hợp lệ và giờ tự do như "19:00 Thứ Sáu"', async () => {
    const res = await post(
      { ...validBody, dateOptions: ['2026-12-31T19:00', '2026-12-31T19:00:30', '19:00 Thứ Sáu'] },
      userToken
    );
    expect(res.status).toBe(201);
  });

  it('từ chối giờ trông như ngày nhưng sai (tháng 13, ngày 31/02, giờ 25)', async () => {
    for (const bad of ['2026-13-01T19:00', '2026-02-31T19:00', '2026-12-31T25:00', '2026-12-31T']) {
      const res = await post({ ...validBody, dateOptions: [bad] }, userToken);
      expect(res.status, bad).toBe(400);
      const body = (await res.json()) as { message: string };
      expect(body.message).toMatch(/thời gian|giờ/i);
    }
  });

  it('từ chối mốc giờ dài quá 200 ký tự, địa điểm và bia vẫn là văn bản tự do', async () => {
    const long = await post({ ...validBody, dateOptions: ['x'.repeat(201)] }, userToken);
    expect(long.status).toBe(400);
    const free = await post(
      { ...validBody, locationOptions: ['2026-13-99 quán lạ'], beerOptions: ['???'] },
      userToken
    );
    expect(free.status).toBe(201);
  });
});
