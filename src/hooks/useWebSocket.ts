import { useEffect, useRef, useCallback } from 'react';
import { User, EventData, OptionPayload, CommentPayload, LockPayload } from '../types';
import { getPinToken } from '../utils/storage';

interface UseWebSocketProps {
  currentEventId: string | null;
  currentUser: User | null;
  setCurrentEventData: React.Dispatch<React.SetStateAction<EventData | null>>;
  setEvents: React.Dispatch<React.SetStateAction<EventData[]>>;
  navigateToEvent: (id: string | null) => void;
  setIsJoinModalOpen: (open: boolean) => void;
  // Gọi khi kết nối lại sau khi tạm ngắt, để tải lại dữ liệu có thể đã cũ
  onResync?: () => void;
  // Báo lỗi cho người dùng (Toast); không dùng alert()
  onError?: (message: string) => void;
}

// Ngắt WebSocket khi tab bị ẩn quá lâu hoặc người dùng không thao tác,
// để Cloud Run không tính tiền cho các tab bị bỏ quên
export const HIDDEN_DISCONNECT_MS = 60 * 1000;
export const IDLE_DISCONNECT_MS = 15 * 60 * 1000;
// Server (RATE_LIMIT_MS = 500) bỏ qua thao tác quá sát nhau; giữ khoảng cách an toàn
export const ACTION_GAP_MS = 550;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

export function useWebSocket({
  currentEventId,
  currentUser,
  setCurrentEventData,
  setEvents,
  navigateToEvent,
  setIsJoinModalOpen,
  onResync,
  onError = console.error,
}: UseWebSocketProps) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);
  const connectWsRef = useRef<(() => void) | null>(null);
  // true khi chủ động ngắt (tab ẩn, không thao tác, unmount): không tự kết nối lại
  const pausedRef = useRef(false);
  const needsResyncRef = useRef(false);
  const pendingRef = useRef<string[]>([]);
  const onResyncRef = useRef(onResync);
  const lastActionAtRef = useRef(0);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Gửi lần lượt hàng đợi, mỗi thao tác cách nhau ít nhất ACTION_GAP_MS
  const flushPending = () => {
    if (flushTimerRef.current) return;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      if (pendingRef.current.length) connectWsRef.current?.();
      return;
    }
    const msg = pendingRef.current[0];
    if (msg === undefined) return;
    const wait = lastActionAtRef.current + ACTION_GAP_MS - Date.now();
    if (wait > 0) {
      flushTimerRef.current = setTimeout(() => {
        flushTimerRef.current = null;
        flushPendingRef.current();
      }, wait);
      return;
    }
    pendingRef.current.shift();
    ws.send(msg);
    lastActionAtRef.current = Date.now();
    if (pendingRef.current.length) flushPendingRef.current();
  };
  const flushPendingRef = useRef(flushPending);
  useEffect(() => {
    flushPendingRef.current = flushPending;
  });

  useEffect(() => {
    onResyncRef.current = onResync;
  }, [onResync]);

  const connectWebSocket = useCallback(() => {
    if (wsRef.current) return;
    pausedRef.current = false;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    let wsUrl: string;
    if (window.location.port === '5173') {
      wsUrl = `${protocol}//${window.location.hostname}:3001`;
    } else {
      wsUrl = `${protocol}//${window.location.host}`;
    }

    console.log(`Đang kết nối WebSockets tới: ${wsUrl}`);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('Đã kết nối WebSockets thành công tới BeerVote Server!');
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);

      if (currentEventId) {
        ws.send(
          JSON.stringify({
            type: 'JOIN_EVENT',
            eventId: currentEventId,
            pinToken: getPinToken(currentEventId) || undefined,
            authToken: currentUser?.token || undefined,
          })
        );
      } else {
        ws.send(JSON.stringify({ type: 'JOIN_DASHBOARD' }));
      }

      // Gửi các thao tác người dùng bấm trong lúc đang mất kết nối
      flushPendingRef.current();

      if (needsResyncRef.current) {
        needsResyncRef.current = false;
        onResyncRef.current?.();
      }
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log('Nhận WebSocket Event:', message.type);

        if (message.type === 'EVENT_UPDATED') {
          if (message.eventId === currentEventId) {
            setCurrentEventData(message.eventData);
          }
        } else if (message.type === 'DASHBOARD_UPDATED') {
          if (!currentEventId) {
            setEvents(message.events);
          }
        } else if (message.type === 'EVENT_DELETED') {
          setEvents((prev) => prev.filter((e) => e.id !== message.eventId));
          if (message.eventId === currentEventId) {
            navigateToEvent(null);
          }
        }
      } catch (err) {
        console.error('Lỗi phân tích tin nhắn WebSocket:', err);
      }
    };

    ws.onclose = () => {
      // Socket cũ đã bị thay bằng socket mới (đổi trang, tạm ngắt): bỏ qua
      if (wsRef.current !== ws) return;
      wsRef.current = null;
      needsResyncRef.current = true;
      if (pausedRef.current) {
        console.log('Đã tạm ngắt WebSocket (tab ẩn hoặc không thao tác).');
        return;
      }
      console.log('Kết nối WebSocket đã bị ngắt. Đang thử kết nối lại sau 3s...');
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = setTimeout(() => {
        if (connectWsRef.current) {
          connectWsRef.current();
        }
      }, 3000);
    };

    ws.onerror = (err) => {
      // Socket đã bị chủ động thay/đóng (đổi trang, tạm ngắt) thì lỗi này là bình thường (K-1)
      if (wsRef.current !== ws) return;
      console.error('Lỗi kết nối WebSocket:', err);
      ws.close();
    };
  }, [currentEventId, navigateToEvent, currentUser?.token, setCurrentEventData, setEvents]);

  const pauseWebSocket = useCallback((markResync = true) => {
    pausedRef.current = true;
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    if (flushTimerRef.current) {
      clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      if (markResync) needsResyncRef.current = true;
      ws.close();
      console.log('Đã tạm ngắt WebSocket.');
    }
  }, []);

  useEffect(() => {
    connectWsRef.current = connectWebSocket;
    connectWebSocket();
    return () => {
      // Đổi trang hoặc unmount: trang mới tự tải dữ liệu, không cần resync
      pauseWebSocket(false);
    };
  }, [connectWebSocket, pauseWebSocket]);

  // Tạm ngắt khi tab ẩn lâu hoặc không thao tác; kết nối lại khi người dùng quay lại
  useEffect(() => {
    let hiddenTimer: ReturnType<typeof setTimeout> | null = null;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    const resume = () => {
      if (!wsRef.current) connectWsRef.current?.();
    };
    const resetIdle = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => pauseWebSocket(), IDLE_DISCONNECT_MS);
    };
    const onActivity = () => {
      if (document.visibilityState !== 'visible') return;
      resetIdle();
      resume();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (hiddenTimer) clearTimeout(hiddenTimer);
        hiddenTimer = setTimeout(() => pauseWebSocket(), HIDDEN_DISCONNECT_MS);
      } else {
        if (hiddenTimer) clearTimeout(hiddenTimer);
        resetIdle();
        resume();
      }
    };

    resetIdle();
    document.addEventListener('visibilitychange', onVisibility);
    ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, onActivity, { passive: true }));
    return () => {
      if (hiddenTimer) clearTimeout(hiddenTimer);
      if (idleTimer) clearTimeout(idleTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, onActivity));
    };
  }, [pauseWebSocket]);

  // Gửi ngay nếu đang kết nối; nếu không thì xếp hàng và kết nối lại
  // Gửi ngay nếu đang kết nối; nếu không thì xếp hàng và kết nối lại.
  // Các thao tác được giãn cách ACTION_GAP_MS vì server bỏ qua thao tác cách nhau < 500 ms (K-12).
  const sendOrQueue = (payload: Record<string, unknown>) => {
    pendingRef.current.push(JSON.stringify(payload));
    flushPendingRef.current();
  };

  const handleVoteToggle = (
    eventId: string,
    optionId: string,
    _userId?: string,
    _userName?: string
  ) => {
    if (!currentUser) {
      setIsJoinModalOpen(true);
      return;
    }
    sendOrQueue({
      type: 'VOTE_TOGGLE',
      eventId,
      optionId,
      pinToken: getPinToken(eventId) || undefined,
      authToken: currentUser.token,
    });
  };

  const handleAddOption = (optionData: OptionPayload | null) => {
    if (!currentUser) {
      setIsJoinModalOpen(true);
      return;
    }
    if (!optionData) return;
    sendOrQueue({
      type: 'ADD_OPTION',
      ...optionData,
      pinToken: getPinToken(optionData.eventId) || undefined,
      authToken: currentUser.token,
    });
  };

  const handleAddComment = (commentData: CommentPayload | null) => {
    if (!currentUser) {
      setIsJoinModalOpen(true);
      return;
    }
    if (!commentData) return;
    sendOrQueue({
      type: 'ADD_COMMENT',
      ...commentData,
      pinToken: getPinToken(commentData.eventId) || undefined,
      authToken: currentUser.token,
    });
  };

  const handleLockEvent = (lockData: LockPayload) => {
    if (!currentUser) {
      setIsJoinModalOpen(true);
      return;
    }
    sendOrQueue({
      type: 'LOCK_EVENT',
      ...lockData,
      pinToken: getPinToken(lockData.eventId) || undefined,
      authToken: currentUser.token,
    });
  };

  const handleUnlockEvent = (eventId: string) => {
    if (!currentUser) return;
    sendOrQueue({
      type: 'UNLOCK_EVENT',
      eventId,
      pinToken: getPinToken(eventId) || undefined,
      authToken: currentUser.token,
    });
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentUser.token}`,
        },
      });
      if (res.ok) {
        navigateToEvent(null);
        setEvents((prev) => prev.filter((e) => e.id !== eventId));
      } else {
        onError('Không thể xóa kèo nhậu này. Bạn có phải Chủ Kèo không?');
      }
    } catch {
      onError('Lỗi kết nối khi xóa kèo nhậu!');
    }
  };

  return {
    wsRef,
    handleVoteToggle,
    handleAddOption,
    handleAddComment,
    handleLockEvent,
    handleUnlockEvent,
    handleDeleteEvent,
  };
}
