import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import {
  readDB,
  writeDB,
  insertEvent,
  insertOptions,
  sanitizeEvent,
  getEventDetail,
  hashPin,
} from '../db/store.js';
import { encryptPin, decryptPin } from '../utils/pinVault.js';
import { DBEvent, DBOption } from '../db/types.js';
import { supabase } from '../db/client.js';
import { publishEventDeleted, publishDashboardUpdate } from '../redis.js';
import {
  verifyAuthToken,
  getAuthUserFromHeader,
  signPinToken,
  verifyPinToken,
} from '../utils/jwt.js';

const router = Router();

// Lấy danh sách các kèo nhậu (Dashboard summary)
router.get('/', (_req: Request, res: Response) => {
  const db = readDB();
  const summaryEvents = db.events.map((event) => {
    const votesCount = db.votes.filter((v) => v.eventId === event.id).length;
    const commentsCount = db.comments.filter((c) => c.eventId === event.id).length;
    const optionsCount = db.options.filter((o) => o.eventId === event.id).length;
    return { ...sanitizeEvent(event), votesCount, commentsCount, optionsCount };
  });
  summaryEvents.sort((a, b) => {
    if (a.status === b.status)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    return a.status === 'voting' ? -1 : 1;
  });
  res.json(summaryEvents);
});

// Lấy chi tiết kèo nhậu (Event detail)
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const pinToken = req.headers['x-pin-token'] as string | undefined;
  const authHeader = req.headers['authorization'];
  let authToken = '';
  if (authHeader && authHeader.startsWith('Bearer ')) {
    authToken = authHeader.substring(7);
  }

  const db = readDB();
  const event = db.events.find((e) => e.id === id);
  if (!event) return res.status(404).json({ message: 'Không tìm thấy kèo nhậu này!' });

  let isCreator = false;
  if (authToken) {
    const userPayload = verifyAuthToken(authToken);
    if (userPayload && userPayload.userId === event.creatorId) {
      isCreator = true;
    }
  }

  if (!isCreator) {
    if (!event.partyPinHash) {
      // no pin required
    } else {
      if (!pinToken || !verifyPinToken(pinToken, event.id)) {
        return res.status(403).json({ message: 'Yêu cầu xác thực PIN!' });
      }
    }
  }

  const eventDetail = getEventDetail(db, id);
  if (eventDetail && isCreator) {
    // PIN lưu dạng mã hoá, chỉ giải mã để trả cho chủ kèo
    eventDetail.partyPin = event.partyPin ? decryptPin(event.partyPin) : undefined;
  }
  res.json(eventDetail);
});

// Mốc giờ: văn bản tự do được phép ("19:00 Thứ Sáu"), nhưng chuỗi bắt đầu bằng ngày kiểu
// YYYY-MM-DD thì phải là datetime-local hợp lệ (UI luôn gửi dạng này)
function isValidDateOption(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return true;
  const m =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?$/.exec(
      value
    );
  if (!m) return false;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map((x) => Number(x ?? 0));
  if (month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day >= 1 && day <= daysInMonth;
}

// Tạo kèo nhậu mới
router.post('/', async (req: Request, res: Response) => {
  // Người tạo lấy từ token đăng nhập, không tin các trường creator* trong body
  const user = getAuthUserFromHeader(req.headers['authorization']);
  if (!user) return res.status(401).json({ message: 'Bạn cần đăng nhập để tạo kèo!' });

  const { title, dateOptions, locationOptions, beerOptions, partyPin } = req.body;
  const creatorId = user.userId;
  const creatorName = user.username || user.nickname;
  const creatorNickname = user.nickname;
  const creatorRealName = user.realName;
  const creatorUsername = user.username;

  if (!title) {
    return res.status(400).json({ message: 'Tên kèo là bắt buộc!' });
  }
  if (typeof title !== 'string' || title.trim().length > 100) {
    return res.status(400).json({ message: 'Tên kèo không được vượt quá 100 ký tự!' });
  }

  if (Array.isArray(dateOptions)) {
    const bad = dateOptions.find(
      (opt) =>
        typeof opt === 'string' && (opt.trim().length > 200 || !isValidDateOption(opt.trim()))
    );
    if (bad !== undefined) {
      return res.status(400).json({
        message: 'Thời gian không hợp lệ! Hãy chọn ngày giờ đúng định dạng (vd 2026-12-31T19:00).',
      });
    }
  }

  const eventId = randomUUID();
  // We no longer generate or store creatorToken
  const pinHash =
    partyPin && /^\d{6}$/.test(String(partyPin)) ? hashPin(String(partyPin)) : undefined;

  const newEvent: DBEvent = {
    id: eventId,
    title: title.trim(),
    creatorId,
    creatorName,
    creatorNickname,
    creatorRealName: creatorRealName || '',
    creatorUsername: creatorUsername || '',
    partyPin: pinHash ? encryptPin(String(partyPin)) : undefined,
    partyPinHash: pinHash,
    status: 'voting',
    createdAt: new Date().toISOString(),
    lockedAt: null,
    finalDateTime: null,
    finalLocation: null,
    finalBeerStyle: null,
  };

  // 1. Chèn event mới vào DB/cache
  await insertEvent(newEvent);

  // 2. Gom các options để chèn
  const optionsToInsert: DBOption[] = [];
  const buildOption = (value: string, type: 'datetime' | 'location' | 'beer') => {
    const trimmed = value?.trim();
    if (!trimmed || trimmed.length > 200) return;
    optionsToInsert.push({
      id: randomUUID(),
      eventId,
      type,
      value: trimmed,
      creatorId,
      creatorName,
      creatorNickname,
      creatorRealName: creatorRealName || '',
      creatorUsername: creatorUsername || '',
      createdAt: new Date().toISOString(),
    });
  };

  if (Array.isArray(dateOptions)) dateOptions.forEach((opt) => buildOption(opt, 'datetime'));
  if (Array.isArray(locationOptions))
    locationOptions.forEach((opt) => buildOption(opt, 'location'));
  if (Array.isArray(beerOptions)) beerOptions.forEach((opt) => buildOption(opt, 'beer'));

  if (optionsToInsert.length > 0) {
    await insertOptions(optionsToInsert);
  }

  publishDashboardUpdate();
  res.status(201).json(sanitizeEvent(newEvent));
});

// Xác thực PIN sự kiện
router.post('/:id/verify-pin', (req: Request, res: Response) => {
  const { id } = req.params;
  const { pin } = req.body;
  if (!pin || !/^\d{6}$/.test(String(pin))) {
    return res.status(400).json({ valid: false, message: 'PIN phải là 6 chữ số!' });
  }
  const db = readDB();
  const event = db.events.find((e) => e.id === id);
  if (!event)
    return res.status(404).json({ valid: false, message: 'Không tìm thấy kèo nhậu này!' });

  if (!event.partyPinHash) {
    return res.json({ valid: true, pinToken: signPinToken(id) });
  }
  if (hashPin(String(pin)) === event.partyPinHash) {
    return res.json({ valid: true, pinToken: signPinToken(id) });
  }
  res.json({ valid: false });
});

// Xóa kèo nhậu
router.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const authHeader = req.headers['authorization'];
  let authToken = '';
  if (authHeader && authHeader.startsWith('Bearer ')) {
    authToken = authHeader.substring(7);
  }

  const db = readDB();
  const eventIndex = db.events.findIndex((e) => e.id === id);
  if (eventIndex === -1) return res.status(404).json({ message: 'Không tìm thấy kèo nhậu này!' });

  const event = db.events[eventIndex];

  let authorized = false;
  if (authToken) {
    const userPayload = verifyAuthToken(authToken);
    if (userPayload && userPayload.userId === event.creatorId) {
      authorized = true;
    }
  }

  if (!authorized) return res.status(403).json({ message: 'Bạn không có quyền xóa kèo nhậu này!' });

  // 1. Cập nhật cache cục bộ
  db.events.splice(eventIndex, 1);
  db.options = db.options.filter((o) => o.eventId !== id);
  db.votes = db.votes.filter((v) => v.eventId !== id);
  db.comments = db.comments.filter((c) => c.eventId !== id);

  // 2. Xóa dữ liệu vĩnh viễn
  if (supabase) {
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) console.error('❌ Lỗi xóa event trên Supabase:', error.message);
  } else {
    writeDB(db);
  }

  publishEventDeleted(id);
  publishDashboardUpdate();
  res.json({ message: 'Kèo nhậu đã được xóa!' });
});

export default router;
