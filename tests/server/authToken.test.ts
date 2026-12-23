import { describe, it, expect, beforeAll, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import jsonwebtoken from 'jsonwebtoken';
import type { WebSocket } from 'ws';
import type { DBUser, DBEvent } from '../../server/db/types';

vi.mock('../../server/redis', () => ({
  publishDashboardUpdate: vi.fn(),
  publishEventUpdate: vi.fn(),
  publishEventDeleted: vi.fn(),
}));

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'beervote-auth-'));
process.env.DB_FILE = path.join(tmpDir, 'db.json');
process.env.JWT_SECRET = 'test-secret';

const user: DBUser = {
  id: 'usr_a',
  authMethod: 'guest',
  nickname: 'A',
  realName: 'A A',
  username: 'a',
  createdAt: new Date().toISOString(),
};

const event: DBEvent = {
  id: 'evt_1',
  title: 'Kèo',
  creatorId: 'usr_creator',
  creatorName: 'creator',
  status: 'voting',
  createdAt: new Date().toISOString(),
};

let jwt: typeof import('../../server/utils/jwt');
let store: typeof import('../../server/db/store');
let handlers: typeof import('../../server/websocket/handlers');
let wsServer: typeof import('../../server/websocket/server');

function fakeSocket(): WebSocket {
  const ws = { readyState: 1, send: vi.fn() } as unknown as WebSocket;
  wsServer.clients.set(ws, { currentEventId: null, isLocal: true, lastActionAt: 0 });
  return ws;
}

beforeAll(async () => {
  jwt = await import('../../server/utils/jwt');
  store = await import('../../server/db/store');
  handlers = await import('../../server/websocket/handlers');
  wsServer = await import('../../server/websocket/server');
  await store.initDB();
});

describe('verifyAuthToken', () => {
  it('chấp nhận token đăng nhập hợp lệ', () => {
    const payload = jwt.verifyAuthToken(jwt.signAuthToken(user));
    expect(payload?.userId).toBe('usr_a');
  });

  it('từ chối token PIN', () => {
    expect(jwt.verifyAuthToken(jwt.signPinToken('evt_1'))).toBeNull();
  });

  it('từ chối token thiếu hoặc rỗng userId, hoặc userId không phải chuỗi', () => {
    expect(jwt.verifyAuthToken(jsonwebtoken.sign({}, 'test-secret'))).toBeNull();
    expect(jwt.verifyAuthToken(jsonwebtoken.sign({ userId: '' }, 'test-secret'))).toBeNull();
    expect(jwt.verifyAuthToken(jsonwebtoken.sign({ userId: 5 }, 'test-secret'))).toBeNull();
  });

  it('từ chối token sai chữ ký và chuỗi rác', () => {
    expect(jwt.verifyAuthToken(jsonwebtoken.sign({ userId: 'x' }, 'other'))).toBeNull();
    expect(jwt.verifyAuthToken('rac')).toBeNull();
  });

  it('getAuthUserFromHeader vẫn hoạt động', () => {
    const token = jwt.signAuthToken(user);
    expect(jwt.getAuthUserFromHeader(`Bearer ${token}`)?.userId).toBe('usr_a');
    expect(jwt.getAuthUserFromHeader(`Bearer ${jwt.signPinToken('evt_1')}`)).toBeNull();
    expect(jwt.getAuthUserFromHeader(undefined)).toBeNull();
  });
});

describe('WS với token PIN làm authToken', () => {
  it('không làm thay đổi cacheDB', async () => {
    store.cacheDB.events = [{ ...event }];
    store.cacheDB.options = [
      {
        id: 'opt_1',
        eventId: 'evt_1',
        type: 'beer',
        value: 'Bia',
        creatorId: 'usr_creator',
        creatorName: 'creator',
        createdAt: new Date().toISOString(),
      },
    ];
    store.cacheDB.votes = [];
    store.cacheDB.comments = [];
    const before = JSON.stringify(store.cacheDB);
    const pinToken = jwt.signPinToken('evt_1');

    const actions = [
      { type: 'VOTE_TOGGLE', eventId: 'evt_1', optionId: 'opt_1' },
      { type: 'ADD_OPTION', eventId: 'evt_1', optType: 'beer' as const, value: 'Bia mới' },
      { type: 'ADD_COMMENT', eventId: 'evt_1', content: 'xin chào' },
      {
        type: 'LOCK_EVENT',
        eventId: 'evt_1',
        finalDateTime: '19:00',
        finalLocation: 'A',
        finalBeerStyle: 'B',
      },
      { type: 'UNLOCK_EVENT', eventId: 'evt_1' },
    ];
    for (const a of actions) {
      await handlers.handleWebSocketMessage(fakeSocket(), {
        ...a,
        authToken: pinToken,
        pinToken,
      });
    }
    expect(JSON.stringify(store.cacheDB)).toBe(before);
  });

  it('token đăng nhập thật vẫn bình chọn được', async () => {
    store.cacheDB.votes = [];
    await handlers.handleWebSocketMessage(fakeSocket(), {
      type: 'VOTE_TOGGLE',
      eventId: 'evt_1',
      optionId: 'opt_1',
      authToken: jwt.signAuthToken(user),
    });
    expect(store.cacheDB.votes).toHaveLength(1);
    expect(store.cacheDB.votes[0].userId).toBe('usr_a');
  });
});
