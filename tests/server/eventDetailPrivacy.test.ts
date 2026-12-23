import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';

vi.mock('../../server/redis', () => ({
  publishDashboardUpdate: vi.fn(),
  publishEventUpdate: vi.fn(),
  publishEventDeleted: vi.fn(),
}));

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'beervote-priv-'));
process.env.DB_FILE = path.join(tmpDir, 'db.json');
process.env.JWT_SECRET = 'test-secret';

let store: typeof import('../../server/db/store');
let server: Server;
let baseUrl = '';

const now = new Date().toISOString();

beforeAll(async () => {
  store = await import('../../server/db/store');
  const { default: eventRoutes } = await import('../../server/routes/events');
  store.cacheDB.events = [
    {
      id: 'evt_1',
      title: 'Kèo',
      creatorId: 'c',
      creatorName: 'c',
      status: 'voting',
      createdAt: now,
    },
  ];
  store.cacheDB.options = [];
  store.cacheDB.votes = [
    {
      id: 'v1',
      eventId: 'evt_1',
      optionId: 'o1',
      userId: 'u1',
      userName: 'u1',
      userEmail: 'u1@example.com',
      createdAt: now,
    },
  ];
  store.cacheDB.comments = [
    {
      id: 'c1',
      eventId: 'evt_1',
      userId: 'u1',
      userName: 'u1',
      content: 'hi',
      userEmail: 'u1@example.com',
      createdAt: now,
    },
  ];
  const app = express();
  app.use(express.json());
  app.use('/api/events', eventRoutes);
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('privacy: userEmail', () => {
  it('getEventDetail không chứa userEmail trong votes và comments', () => {
    const detail = store.getEventDetail(store.cacheDB, 'evt_1');
    expect(detail?.votes).toHaveLength(1);
    expect(detail?.comments).toHaveLength(1);
    expect(JSON.stringify(detail)).not.toContain('u1@example.com');
    expect(detail?.votes[0]).not.toHaveProperty('userEmail');
    expect(detail?.comments[0]).not.toHaveProperty('userEmail');
  });

  it('GET /api/events/:id không lộ email', async () => {
    const res = await fetch(`${baseUrl}/api/events/evt_1`);
    expect(res.status).toBe(200);
    expect(await res.text()).not.toContain('u1@example.com');
  });

  it('không làm đổi dữ liệu gốc trong cache', () => {
    store.getEventDetail(store.cacheDB, 'evt_1');
    expect(store.cacheDB.votes[0].userEmail).toBe('u1@example.com');
  });
});
