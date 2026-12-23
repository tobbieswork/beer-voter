import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import type { DBUser } from '../../server/db/types';

const redis = vi.hoisted(() => ({
  publishDashboardUpdate: vi.fn(),
  publishEventUpdate: vi.fn(),
  publishEventDeleted: vi.fn(),
}));
vi.mock('../../server/redis', () => redis);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'beervote-del-'));
const dbFile = path.join(tmpDir, 'db.json');
process.env.DB_FILE = dbFile;
process.env.JWT_SECRET = 'test-secret';

const creator: DBUser = {
  id: 'usr_c',
  authMethod: 'guest',
  nickname: 'C',
  realName: 'C C',
  username: 'c',
  createdAt: new Date().toISOString(),
};

let store: typeof import('../../server/db/store');
let jwt: typeof import('../../server/utils/jwt');
let server: Server;
let baseUrl = '';
const now = new Date().toISOString();

function seed(): void {
  store.cacheDB.events = ['e1', 'e2'].map((id) => ({
    id,
    title: id,
    creatorId: 'usr_c',
    creatorName: 'c',
    status: 'voting' as const,
    createdAt: now,
  }));
  store.cacheDB.options = ['e1', 'e2'].map((eventId) => ({
    id: `o_${eventId}`,
    eventId,
    type: 'beer' as const,
    value: 'Bia',
    creatorId: 'usr_c',
    creatorName: 'c',
    createdAt: now,
  }));
  store.cacheDB.votes = ['e1', 'e2'].map((eventId) => ({
    id: `v_${eventId}`,
    eventId,
    optionId: `o_${eventId}`,
    userId: 'usr_c',
    userName: 'c',
    createdAt: now,
  }));
  store.cacheDB.comments = ['e1', 'e2'].map((eventId) => ({
    id: `c_${eventId}`,
    eventId,
    userId: 'usr_c',
    userName: 'c',
    content: 'hi',
    createdAt: now,
  }));
}

beforeAll(async () => {
  store = await import('../../server/db/store');
  jwt = await import('../../server/utils/jwt');
  const { default: eventRoutes } = await import('../../server/routes/events');
  await store.initDB();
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

describe('A-1: deleteEvent trong store', () => {
  it('xoá kèo cùng options/votes/comments của nó và ghi xuống file local', async () => {
    seed();
    await store.deleteEvent('e1');
    expect(store.cacheDB.events.map((e) => e.id)).toEqual(['e2']);
    expect(store.cacheDB.options.map((o) => o.eventId)).toEqual(['e2']);
    expect(store.cacheDB.votes.map((v) => v.eventId)).toEqual(['e2']);
    expect(store.cacheDB.comments.map((c) => c.eventId)).toEqual(['e2']);
    const saved = JSON.parse(fs.readFileSync(dbFile, 'utf8')) as { events: { id: string }[] };
    expect(saved.events.map((e) => e.id)).toEqual(['e2']);
  });

  it('DELETE /api/events/:id: chủ kèo xoá được, người khác bị 403', async () => {
    seed();
    const other = jwt.signAuthToken({ ...creator, id: 'usr_x' });
    const denied = await fetch(`${baseUrl}/api/events/e1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${other}` },
    });
    expect(denied.status).toBe(403);
    expect(store.cacheDB.events).toHaveLength(2);

    const ok = await fetch(`${baseUrl}/api/events/e1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${jwt.signAuthToken(creator)}` },
    });
    expect(ok.status).toBe(200);
    expect(store.cacheDB.events.map((e) => e.id)).toEqual(['e2']);
    expect(redis.publishEventDeleted).toHaveBeenCalledWith('e1');

    const missing = await fetch(`${baseUrl}/api/events/e1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${jwt.signAuthToken(creator)}` },
    });
    expect(missing.status).toBe(404);
  });
});
