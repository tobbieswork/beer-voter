import { useCallback, useEffect, useRef, useState } from 'react';
import { EventData } from '../types';
import { getPinToken, clearPinToken } from '../utils/storage';

// Trạng thái tải trang kèo (tech-spec §3). PIN 403 không phải trạng thái riêng:
// hook gọi onPinRequired để App hiện bước nhập PIN tại chỗ.
export type EventLoadStatus = 'loading' | 'ready' | 'not-found' | 'error';

interface UseEventLoaderProps {
  eventId: string | null;
  userId: string | null;
  authToken: string | null;
  // Đã có dữ liệu của kèo này: tải lại thất bại thì giữ nguyên màn hình, không báo lỗi
  hasData: boolean;
  // Có dữ liệu mới; pinToken là token PIN đã lưu (nếu có) để App gửi JOIN_EVENT
  onLoaded: (data: EventData, pinToken: string | null) => void;
  onPinRequired: (eventId: string) => void;
}

// Một bộ tải duy nhất cho trang kèo: dùng cho lần vào trang, tải lại sau nhập PIN,
// kết nối lại WebSocket và nút "Thử lại" (A-2).
export function useEventLoader({
  eventId,
  userId,
  authToken,
  hasData,
  onLoaded,
  onPinRequired,
}: UseEventLoaderProps) {
  // Kết quả gắn với id kèo: đổi kèo thì tự coi là đang tải, không cần setState đồng bộ
  const [result, setResult] = useState<{ id: string; status: EventLoadStatus } | null>(null);
  const seqRef = useRef(0);
  const hasDataRef = useRef(hasData);
  const onLoadedRef = useRef(onLoaded);
  const onPinRequiredRef = useRef(onPinRequired);
  useEffect(() => {
    hasDataRef.current = hasData;
    onLoadedRef.current = onLoaded;
    onPinRequiredRef.current = onPinRequired;
  });

  // Bỏ phản hồi của các lần tải đang chờ
  const invalidate = useCallback(() => {
    seqRef.current += 1;
  }, []);

  const load = useCallback(
    async (id: string) => {
      const seq = ++seqRef.current;
      const pinToken = getPinToken(id);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (pinToken) headers['X-Pin-Token'] = pinToken;
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
      const finish = (status: Exclude<EventLoadStatus, 'loading'>) => {
        if (seq !== seqRef.current) return;
        // Đã có dữ liệu cũ của kèo này thì lỗi tải lại không được che mất nó
        const keep = status === 'error' && hasDataRef.current;
        setResult({ id, status: keep ? 'ready' : status });
      };
      try {
        const response = await fetch(`/api/events/${encodeURIComponent(id)}`, { headers });
        if (seq !== seqRef.current) return;
        if (response.ok) {
          const data = (await response.json()) as EventData;
          if (seq !== seqRef.current) return;
          onLoadedRef.current(data, pinToken);
          finish('ready');
        } else if (response.status === 403) {
          clearPinToken(id);
          onPinRequiredRef.current(id);
        } else if (response.status === 404) {
          finish('not-found');
        } else {
          finish('error');
        }
      } catch {
        finish('error');
      }
    },
    [authToken]
  );

  // Vào trang hoặc đổi người dùng thì tải lại; rời trang thì bỏ phản hồi đang chờ
  useEffect(() => {
    if (!eventId) return;
    void load(eventId);
    return invalidate;
    // userId: đăng nhập xong phải tải lại để biết có phải chủ kèo hay không
  }, [eventId, userId, load, invalidate]);

  const reload = useCallback(() => {
    if (!eventId) return;
    // Chỉ hiện lại màn hình tải khi chưa có dữ liệu để giữ lại
    if (!hasDataRef.current) setResult({ id: eventId, status: 'loading' });
    void load(eventId);
  }, [eventId, load]);

  const status: EventLoadStatus =
    eventId && result && result.id === eventId ? result.status : 'loading';
  return { status, reload };
}
