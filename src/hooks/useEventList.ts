import { useCallback, useEffect, useRef, useState } from 'react';
import { EventData } from '../types';

export type EventListStatus = 'loading' | 'ready' | 'error';

interface UseEventListProps {
  // Chỉ tải khi đang ở Lounge / Kèo Của Tôi (không ở trang một kèo)
  active: boolean;
  userId: string | null;
  // Đã có danh sách cũ: tải lại thất bại thì giữ nguyên, không báo lỗi
  hasData: boolean;
  onLoaded: (events: EventData[]) => void;
}

// Bộ tải danh sách kèo với trạng thái rõ ràng (loading / ready / error) cho tech-spec §3
export function useEventList({ active, userId, hasData, onLoaded }: UseEventListProps) {
  const [status, setStatus] = useState<EventListStatus>('loading');
  const seqRef = useRef(0);
  const hasDataRef = useRef(hasData);
  const onLoadedRef = useRef(onLoaded);
  useEffect(() => {
    hasDataRef.current = hasData;
    onLoadedRef.current = onLoaded;
  });

  const invalidate = useCallback(() => {
    seqRef.current += 1;
  }, []);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    // Chỉ ghi trạng thái khi chưa có lần tải mới hơn
    const settle = (next: EventListStatus) => {
      if (seq === seqRef.current) setStatus(next);
    };
    try {
      const response = await fetch('/api/events');
      if (seq !== seqRef.current) return;
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as EventData[];
      if (seq !== seqRef.current) return;
      onLoadedRef.current(data);
      settle('ready');
    } catch {
      settle(hasDataRef.current ? 'ready' : 'error');
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    void load();
    return invalidate;
    // userId: đăng nhập/đăng xuất đổi "kèo của tôi" nên tải lại như trước đây
  }, [active, userId, load, invalidate]);

  const reload = useCallback(() => {
    if (!hasDataRef.current) setStatus('loading');
    void load();
  }, [load]);

  return { status, reload };
}
