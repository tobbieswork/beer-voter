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

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'beervote-ready-'));
process.env.DB_FILE = path.join(tmpDir, 'db.json');
process.env.JWT_SECRET = 'test-secret';

let store: typeof import('../../server/db/store');
let mw: typeof import('../../server/middleware/dbReady');

async function listen(app: express.Express): Promise<{ server: Server; url: string }> {
  const server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

function buildApp(middleware: express.RequestHandler): express.Express {
  const app = express();
  app.get('/api/ping', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api', middleware);
  app.get('/api/thing', (_req, res) => res.json({ ok: true }));
  return app;
}

const servers: Server[] = [];
afterAll(async () => {
  await Promise.all(servers.map((s) => new Promise<void>((r) => s.close(() => r()))));
});

beforeAll(async () => {
  store = await import('../../server/db/store');
  mw = await import('../../server/middleware/dbReady');
});

describe('S-6: chờ DB sẵn sàng', () => {
  it('trước initDB: ping chạy ngay, /api khác bị giữ lại; sau initDB thì qua', async () => {
    expect(store.isDBReady()).toBe(false);
    const { server, url } = await listen(buildApp(mw.requireDBReady));
    servers.push(server);

    expect((await fetch(`${url}/api/ping`)).status).toBe(200);

    let settled = false;
    const pending = fetch(`${url}/api/thing`).then((r) => {
      settled = true;
      return r;
    });
    await new Promise((r) => setTimeout(r, 100));
    expect(settled).toBe(false);

    await store.initDB();
    expect(store.isDBReady()).toBe(true);
    const res = await pending;
    expect(res.status).toBe(200);
    await expect(store.waitForDB()).resolves.toBeUndefined();
  });

  it('khởi tạo lỗi: trả 503, riêng ping vẫn trả 200', async () => {
    const failing = mw.createDBReadyMiddleware(() => Promise.reject(new Error('boom')));
    const { server, url } = await listen(buildApp(failing));
    servers.push(server);
    expect((await fetch(`${url}/api/thing`)).status).toBe(503);
    expect((await fetch(`${url}/api/ping`)).status).toBe(200);
  });

  it('middleware tự bỏ qua /api/ping dù đứng trước route ping', async () => {
    const failing = mw.createDBReadyMiddleware(() => Promise.reject(new Error('boom')));
    const app = express();
    app.use('/api', failing);
    app.get('/api/ping', (_req, res) => res.json({ status: 'ok' }));
    const { server, url } = await listen(app);
    servers.push(server);
    expect((await fetch(`${url}/api/ping`)).status).toBe(200);
  });
});
