import { Request, Response, NextFunction, RequestHandler } from 'express';
import { waitForDB } from '../db/store.js';

// Chặn các request /api cho tới khi DB nạp xong (tránh 404 giả hoặc ghi đè cache rỗng khi cold start).
// /api/ping luôn được qua vì nó tự báo storage: 'loading'.
export function createDBReadyMiddleware(wait: () => Promise<void>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/ping' || req.originalUrl.split('?')[0] === '/api/ping') return next();
    wait().then(
      () => next(),
      () => {
        res.status(503).json({ message: 'Máy chủ chưa sẵn sàng, vui lòng thử lại sau.' });
      }
    );
  };
}

export const requireDBReady = createDBReadyMiddleware(waitForDB);
