import { useCallback, useEffect, useRef } from 'react';

// Ý định của người dùng khi bấm một thao tác cần danh tính (spec 003, D3).
// Lưu dạng dữ liệu (không phải closure) để còn chạy được sau khi đăng nhập Google tải lại trang.
export type IdentityIntent =
  | { type: 'VOTE'; eventId: string; optionId: string }
  | {
      type: 'ADD_OPTION';
      eventId: string;
      optType: 'datetime' | 'location' | 'beer';
      value: string;
    }
  | { type: 'ADD_COMMENT'; eventId: string; content: string }
  | { type: 'CREATE_EVENT' };

export const PENDING_INTENT_KEY = 'beervote_pending_intent';
// Ý định cũ hơn thời gian này coi như đã bỏ
const INTENT_TTL_MS = 15 * 60 * 1000;

type Stored = IdentityIntent & { createdAt?: number };

// Đọc ý định đang chờ (không xoá)
export function peekPendingIntent(): IdentityIntent | null {
  try {
    const raw = sessionStorage.getItem(PENDING_INTENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Stored;
    if (!parsed || typeof parsed.type !== 'string') return null;
    if (parsed.createdAt && Date.now() - parsed.createdAt > INTENT_TTL_MS) return null;
    const { createdAt: _createdAt, ...intent } = parsed;
    return intent as IdentityIntent;
  } catch {
    return null;
  }
}

function clearStored() {
  try {
    sessionStorage.removeItem(PENDING_INTENT_KEY);
  } catch {
    // sessionStorage có thể bị chặn (chế độ riêng tư); bỏ qua
  }
}

// Trang người dùng đang đứng khi mở đăng nhập. Đăng nhập Google/GitHub tải lại trang về "/",
// nên sau khi quay về ta đưa người dùng lại đúng trang này (K-16).
export const RETURN_TO_KEY = 'beervote_return_to';

export function saveReturnTo(path: string) {
  try {
    sessionStorage.setItem(RETURN_TO_KEY, path);
  } catch {
    // bỏ qua
  }
}

export function takeReturnTo(): string | null {
  try {
    const v = sessionStorage.getItem(RETURN_TO_KEY);
    sessionStorage.removeItem(RETURN_TO_KEY);
    // Chỉ nhận đường dẫn nội bộ
    return v && v.startsWith('/') && !v.startsWith('//') ? v : null;
  } catch {
    return null;
  }
}

export const isOAuthReturn = (search: string) => {
  const p = new URLSearchParams(search);
  return p.get('googleLogin') === 'true' || p.get('githubLogin') === 'true';
};

interface Options {
  hasIdentity: boolean;
  // Thực hiện ý định khi đã có danh tính
  run: (intent: IdentityIntent) => void;
  // Mở sheet đăng nhập / chọn biệt danh
  openSignIn: () => void;
}

// Xem không cần danh tính; chỉ hỏi khi thao tác, đăng nhập xong thì làm tiếp đúng 1 lần.
export function useRequireIdentity({ hasIdentity, run, openSignIn }: Options) {
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  }, [run]);

  const requireIdentity = useCallback(
    (intent: IdentityIntent) => {
      if (hasIdentity) {
        runRef.current(intent);
        return;
      }
      try {
        sessionStorage.setItem(
          PENDING_INTENT_KEY,
          JSON.stringify({ ...intent, createdAt: Date.now() })
        );
      } catch {
        // không lưu được thì người dùng sẽ phải bấm lại sau khi đăng nhập
      }
      openSignIn();
    },
    [hasIdentity, openSignIn]
  );

  const cancelPending = useCallback(() => clearStored(), []);

  // Khi vừa có danh tính (hoặc mở trang sau redirect), chạy ý định đang chờ
  useEffect(() => {
    if (!hasIdentity) return;
    const intent = peekPendingIntent();
    clearStored();
    if (intent) runRef.current(intent);
  }, [hasIdentity]);

  return { requireIdentity, cancelPending };
}
