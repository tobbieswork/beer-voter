import { renderHook, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  useWebSocket,
  HIDDEN_DISCONNECT_MS,
  IDLE_DISCONNECT_MS,
  ACTION_GAP_MS,
} from '../../src/hooks/useWebSocket';
import { User } from '../../src/types';

class FakeWebSocket {
  static OPEN = 1;
  static instances: FakeWebSocket[] = [];
  readyState = 0;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  constructor(public url: string) {
    FakeWebSocket.instances.push(this);
  }
  send(msg: string) {
    this.sent.push(msg);
  }
  close() {
    this.readyState = 3;
    this.onclose?.();
  }
  open() {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.();
  }
}

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}

const user = { id: 'u1', nickname: 'A', token: 't' } as User;

function setup(onResync = vi.fn()) {
  const hook = renderHook(() =>
    useWebSocket({
      currentEventId: null,
      currentUser: user,
      setCurrentEventData: vi.fn(),
      setEvents: vi.fn(),
      navigateToEvent: vi.fn(),
      setIsJoinModalOpen: vi.fn(),
      onResync,
    })
  );
  return { hook, onResync };
}

const latest = () => FakeWebSocket.instances[FakeWebSocket.instances.length - 1];

describe('useWebSocket tự ngắt kết nối', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);
    setVisibility('visible');
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('ngắt khi tab ẩn quá lâu, không tự kết nối lại, và kết nối lại + resync khi quay lại', () => {
    const { onResync } = setup();
    act(() => latest().open());
    expect(FakeWebSocket.instances).toHaveLength(1);

    act(() => setVisibility('hidden'));
    act(() => vi.advanceTimersByTime(HIDDEN_DISCONNECT_MS + 10_000));
    expect(latest().readyState).toBe(3);
    expect(FakeWebSocket.instances).toHaveLength(1);

    act(() => setVisibility('visible'));
    expect(FakeWebSocket.instances).toHaveLength(2);
    act(() => latest().open());
    expect(onResync).toHaveBeenCalledTimes(1);
  });

  it('không ngắt nếu tab quay lại trước khi hết thời gian chờ', () => {
    setup();
    act(() => latest().open());
    act(() => setVisibility('hidden'));
    act(() => vi.advanceTimersByTime(HIDDEN_DISCONNECT_MS / 2));
    act(() => setVisibility('visible'));
    act(() => vi.advanceTimersByTime(HIDDEN_DISCONNECT_MS));
    expect(latest().readyState).toBe(FakeWebSocket.OPEN);
    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  it('ngắt khi không thao tác và kết nối lại khi người dùng thao tác', () => {
    setup();
    act(() => latest().open());
    act(() => vi.advanceTimersByTime(IDLE_DISCONNECT_MS + 1));
    expect(latest().readyState).toBe(3);

    act(() => {
      window.dispatchEvent(new Event('pointerdown'));
    });
    expect(FakeWebSocket.instances).toHaveLength(2);
  });

  it('xếp hàng thao tác vote khi đang ngắt và gửi sau khi kết nối lại', () => {
    const { hook } = setup();
    act(() => latest().open());
    act(() => vi.advanceTimersByTime(IDLE_DISCONNECT_MS + 1));

    act(() => hook.result.current.handleVoteToggle('e1', 'o1'));
    const ws = latest();
    expect(FakeWebSocket.instances).toHaveLength(2);
    act(() => ws.open());
    const types = ws.sent.map((m) => JSON.parse(m).type);
    expect(types).toEqual(['JOIN_DASHBOARD', 'VOTE_TOGGLE']);
  });

  it('K-12: hai thao tác bấm liền nhau được giãn cách để server không bỏ qua', () => {
    const { hook } = setup();
    act(() => latest().open());
    const ws = latest();
    act(() => {
      hook.result.current.handleVoteToggle('e1', 'o1');
      hook.result.current.handleVoteToggle('e1', 'o2');
    });
    const votes = () => ws.sent.map((m) => JSON.parse(m)).filter((m) => m.type === 'VOTE_TOGGLE');
    expect(votes().map((v) => v.optionId)).toEqual(['o1']);
    act(() => vi.advanceTimersByTime(ACTION_GAP_MS));
    expect(votes().map((v) => v.optionId)).toEqual(['o1', 'o2']);
  });

  it('K-1: không log lỗi khi socket đang kết nối bị chủ động đóng', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { hook } = setup();
    const connecting = latest();
    hook.unmount();
    connecting.onerror?.(new Event('error'));
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('vẫn tự kết nối lại sau 3s khi mất mạng ngoài ý muốn', () => {
    setup();
    act(() => latest().open());
    act(() => latest().close());
    act(() => vi.advanceTimersByTime(3000));
    expect(FakeWebSocket.instances).toHaveLength(2);
  });
});
