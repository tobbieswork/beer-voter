/* global process */
import express, { Request, Response } from 'express';
import cors from 'cors';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as Sentry from '@sentry/node';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

// Import các modules nội bộ đã tách
import { initDB, getStorageMode } from './db/store.js';
import authRoutes from './routes/auth.js';
import eventRoutes from './routes/events.js';
import { requireDBReady } from './middleware/dbReady.js';
import { initWebSocketServer } from './websocket/server.js';
import { initRedis } from './redis.js';

if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 1.0,
  });
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Tin tưởng headers từ reverse proxy (Render, Cloudflare, v.v.) để giải quyết đúng giao thức https
app.set('trust proxy', 1);

// Cài đặt security headers
// CSP mặc định của helmet chặn script đăng nhập Google (GSI), nên mở thêm đúng các nguồn cần thiết
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'script-src': ["'self'", 'https://accounts.google.com/gsi/client'],
        'frame-src': ["'self'", 'https://accounts.google.com/gsi/'],
        'connect-src': [
          "'self'",
          'https://accounts.google.com/gsi/',
          'https://*.ingest.sentry.io',
          'https://*.ingest.us.sentry.io',
        ],
        // Avatar Google/GitHub và ảnh QR VietQR
        'img-src': ["'self'", 'data:', 'https:'],
        // Sentry Replay chạy trong web worker tạo từ blob
        'worker-src': ["'self'", 'blob:'],
      },
    },
    // Google khuyến nghị giá trị này để popup/iframe đăng nhập hoạt động
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  })
);

// Cấu hình CORS
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : null;

app.use(
  cors({
    origin: (origin, callback) => {
      if (!allowedOrigins || !origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API kiểm tra tình trạng server (ping)
app.get('/api/ping', (_req: Request, res: Response) => {
  // storage: 'supabase' là bình thường trên production; 'local-fallback' nghĩa là Supabase lỗi
  res.json({ status: 'ok', storage: getStorageMode(), timestamp: new Date().toISOString() });
});

// Chỉ test E2E bật cờ này (chạy nhiều lượt đăng ký trong vài phút); production không đặt
const skipRateLimit = () => process.env.E2E_DISABLE_RATE_LIMIT === '1';

// Global API rate limit
const apiLimiter = rateLimit({
  skip: skipRateLimit,
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 150, // Limit each IP to 150 requests per `window` (here, per 15 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Strict rate limit cho Auth và Verify PIN
const strictLimiter = rateLimit({
  skip: skipRateLimit,
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Limit each IP to 15 requests per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', apiLimiter);
// Các route /api (trừ /api/ping) chờ DB nạp xong
app.use('/api', requireDBReady);

// Kết nối các Routes
app.use('/api/auth', strictLimiter, authRoutes);
app.use('/api/events/:id/verify-pin', strictLimiter);
app.use('/api/events', eventRoutes);

if (process.env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app);
}

// Phục vụ thư mục tĩnh React build (Production)
const distPath = path.join(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req: Request, res: Response, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
  console.log(`📌 [Unified Server] Đang phục vụ thư mục tĩnh React build tại: ${distPath}`);
}

// Khởi tạo HTTP Server & WebSocket Server
const server = http.createServer(app);
initWebSocketServer(server);
initRedis();

const PORT = process.env.PORT || 3001;
// Mặc định 0.0.0.0 cho Cloud Run; test E2E đặt HOST=127.0.0.1
const HOST = process.env.HOST || '0.0.0.0';

// Khởi chạy HTTP Server ngay lập tức để Cloud Run không bị timeout
server.listen(Number(PORT), HOST, () => {
  console.log(`🍺 BeerVote Backend Server đang chạy rực rỡ tại:`);
  console.log(`👉 APIs HTTP & Web: http://${HOST}:${PORT}`);
  console.log(`👉 WebSockets: ws://${HOST}:${PORT}`);
});

// Khởi chạy hệ thống sau khi đồng bộ database ở background
initDB()
  .then(() => {
    console.log('✅ Hoàn tất khởi tạo DB.');
  })
  .catch((err) => {
    console.error('❌ Lỗi khởi tạo DB:', err);
  });
