import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import WebSocket from 'ws';

vi.mock('../../server/redis', () => ({
  publishDashboardUpdate: vi.fn(),
  publishEventUpdate: vi.fn(),
  publishEventDeleted: vi.fn(),
}));

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'beervote-wsb-'));
process.env.DB_FILE = path.join(tmpDir, 'db.json');
process.env.JWT_SECRET = 'test-secret';

let wsServer: typeof import('../../server/websocket/server');
let server: http.Server;
let url = '';
const opened: WebSocket[] = [];

interface Frame {
  type: string;
  eventId?: string;
}

async function connect(join: object): Promise<{ ws: WebSocket; frames: Frame[] }> {
  const ws = new WebSocket(url);
  const frames: Frame[] = [];
  ws.on('message', (data) => frames.push(JSON.parse(String(data)) as Frame));
  opened.push(ws);
  await new Promise<void>((resolve) => ws.once('open', () => resolve()));
  ws.send(JSON.stringify(join));
  return { ws, frames };
}

// Đợi server xử lý xong JOIN (currentEventId đã được gán)
async function waitJoined(expected: number): Promise<void> {
  for (let i = 0; i < 100; i++) {
    const joined = [...wsServer.clients.values()].filter((c) => c.currentEventId !== null);
    if (joined.length >= expected) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error('JOIN không được xử lý kịp');
}

const settle = () => new Promise((r) => setTimeout(r, 80));

beforeAll(async () => {
  wsServer = await import('../../server/websocket/server');
  await (await import('../../server/db/store')).initDB();
  server = http.createServer();
  wsServer.initWebSocketServer(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  opened.forEach((w) => w.terminate());
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('WS broadcast', () => {
  it('EVENT_UPDATED chỉ gửi cho client trong đúng kèo, không gửi cho dashboard', async () => {
    const dash = await connect({ type: 'JOIN_DASHBOARD' });
    // Kèo không PIN, cần có trong DB để JOIN_EVENT được chấp nhận
    const store = await import('../../server/db/store');
    store.cacheDB.events = [
      {
        id: 'evt_1',
        title: 'Kèo',
        creatorId: 'u',
        creatorName: 'u',
        status: 'voting',
        createdAt: new Date().toISOString(),
      },
    ];
    const inEvent = await connect({ type: 'JOIN_EVENT', eventId: 'evt_1' });
    await waitJoined(2);

    wsServer.broadcastToLocalClients('evt_1', {
      id: 'evt_1',
      options: [],
      votes: [],
      comments: [],
    } as unknown as Parameters<typeof wsServer.broadcastToLocalClients>[1]);
    wsServer.broadcastDashboardToLocalClients([]);
    wsServer.broadcastDeletedToLocalClients('evt_1');
    await settle();

    expect(inEvent.frames.map((f) => f.type)).toEqual(['EVENT_UPDATED', 'EVENT_DELETED']);
    expect(dash.frames.map((f) => f.type).sort()).toEqual(['DASHBOARD_UPDATED', 'EVENT_DELETED']);
  });
});
