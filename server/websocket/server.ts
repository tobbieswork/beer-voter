/* global process */
import { WebSocketServer, WebSocket } from 'ws';
import { Server as HttpServer } from 'http';
import { EventDetailPayload, DashboardEventPayload } from '../db/adapters/StorageAdapter.js';
import { handleWebSocketMessage } from './handlers.js';

export interface ClientInfo {
  currentEventId: string | null;
  isLocal: boolean;
  lastActionAt: number;
}

export const clients = new Map<WebSocket, ClientInfo>();
let wss: WebSocketServer;

function isOriginAllowed(
  originHeader: string | undefined,
  hostHeader: string | undefined
): boolean {
  if (!originHeader) {
    return true;
  }

  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    : null;

  if (allowedOrigins) {
    return allowedOrigins.includes(originHeader);
  }

  try {
    const originUrl = new URL(originHeader);
    if (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1') {
      return true;
    }
    if (hostHeader && originUrl.host === hostHeader) {
      return true;
    }
  } catch {
    return false;
  }

  if (process.env.NODE_ENV === 'production') {
    return false;
  }

  return true;
}

export function initWebSocketServer(server: HttpServer): WebSocketServer {
  wss = new WebSocketServer({
    server,
    maxPayload: 16384,
    verifyClient: (info, callback) => {
      const allowed = isOriginAllowed(info.origin, info.req.headers.host);
      if (!allowed) {
        console.warn(`[WebSocket] Từ chối kết nối từ Origin không được phép: ${info.origin}`);
        return callback(false, 403, 'Forbidden: Origin not allowed');
      }
      return callback(true);
    },
  });

  wss.on('connection', (ws: WebSocket, req) => {
    const clientIp = req.socket.remoteAddress || '';
    const isLocal =
      clientIp === '127.0.0.1' || clientIp === '::1' || clientIp === '::ffff:127.0.0.1';
    console.log(`Một thiết bị đã kết nối qua WebSockets! IP: ${clientIp} (Local: ${isLocal})`);

    clients.set(ws, {
      currentEventId: null,
      isLocal,
      lastActionAt: 0,
    });

    ws.on('message', async (messageStr: string) => {
      try {
        const action = JSON.parse(messageStr);
        await handleWebSocketMessage(ws, action);
      } catch (e) {
        console.error('Lỗi xử lý tin nhắn WebSocket:', e);
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });
  });

  return wss;
}

export function broadcastToLocalClients(eventId: string, eventData: EventDetailPayload): void {
  const message = JSON.stringify({ type: 'EVENT_UPDATED', eventId, eventData });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      const info = clients.get(client);
      // Dashboard không nhận EVENT_UPDATED (kèo có PIN sẽ bị lộ chi tiết); nó dùng DASHBOARD_UPDATED
      if (info && info.currentEventId === eventId) {
        client.send(message);
      }
    }
  });
}

export function broadcastDashboardToLocalClients(events: DashboardEventPayload[]): void {
  const message = JSON.stringify({ type: 'DASHBOARD_UPDATED', events });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      const info = clients.get(client);
      if (info && info.currentEventId === 'dashboard') client.send(message);
    }
  });
}

export function broadcastDeletedToLocalClients(eventId: string): void {
  const message = JSON.stringify({ type: 'EVENT_DELETED', eventId });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      const info = clients.get(client);
      if (info && (info.currentEventId === eventId || info.currentEventId === 'dashboard')) {
        client.send(message);
      }
    }
  });
}
