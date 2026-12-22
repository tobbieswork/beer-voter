import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  useRequireIdentity,
  PENDING_INTENT_KEY,
  IdentityIntent,
} from '../../src/hooks/useRequireIdentity';

const vote: IdentityIntent = { type: 'VOTE', eventId: 'e1', optionId: 'o1' };

describe('useRequireIdentity (T2.2)', () => {
  beforeEach(() => sessionStorage.clear());

  it('đã có danh tính thì chạy thao tác ngay, không mở đăng nhập', () => {
    const run = vi.fn();
    const openSignIn = vi.fn();
    const { result } = renderHook(() => useRequireIdentity({ hasIdentity: true, run, openSignIn }));
    act(() => result.current.requireIdentity(vote));
    expect(run).toHaveBeenCalledWith(vote);
    expect(openSignIn).not.toHaveBeenCalled();
  });

  it('chưa có danh tính: lưu ý định, mở đăng nhập; đăng nhập xong chạy đúng 1 lần', () => {
    const run = vi.fn();
    const openSignIn = vi.fn();
    const { result, rerender } = renderHook(
      ({ hasIdentity }) => useRequireIdentity({ hasIdentity, run, openSignIn }),
      { initialProps: { hasIdentity: false } }
    );
    act(() => result.current.requireIdentity(vote));
    expect(openSignIn).toHaveBeenCalledTimes(1);
    expect(run).not.toHaveBeenCalled();
    expect(JSON.parse(sessionStorage.getItem(PENDING_INTENT_KEY) as string)).toMatchObject(vote);

    rerender({ hasIdentity: true });
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith(vote);
    expect(sessionStorage.getItem(PENDING_INTENT_KEY)).toBeNull();

    rerender({ hasIdentity: true });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('huỷ đăng nhập thì bỏ ý định, đăng nhập sau đó không chạy gì', () => {
    const run = vi.fn();
    const { result, rerender } = renderHook(
      ({ hasIdentity }) => useRequireIdentity({ hasIdentity, run, openSignIn: vi.fn() }),
      { initialProps: { hasIdentity: false } }
    );
    act(() => result.current.requireIdentity(vote));
    act(() => result.current.cancelPending());
    rerender({ hasIdentity: true });
    expect(run).not.toHaveBeenCalled();
  });

  it('sống sót qua tải lại trang (đăng nhập Google kiểu redirect)', () => {
    sessionStorage.setItem(PENDING_INTENT_KEY, JSON.stringify(vote));
    const run = vi.fn();
    renderHook(() => useRequireIdentity({ hasIdentity: true, run, openSignIn: vi.fn() }));
    expect(run).toHaveBeenCalledWith(vote);
  });

  it('bỏ qua dữ liệu hỏng hoặc quá hạn trong sessionStorage', () => {
    sessionStorage.setItem(PENDING_INTENT_KEY, '{not json');
    const run = vi.fn();
    renderHook(() => useRequireIdentity({ hasIdentity: true, run, openSignIn: vi.fn() }));
    expect(run).not.toHaveBeenCalled();

    sessionStorage.setItem(
      PENDING_INTENT_KEY,
      JSON.stringify({ ...vote, createdAt: Date.now() - 60 * 60 * 1000 })
    );
    renderHook(() => useRequireIdentity({ hasIdentity: true, run, openSignIn: vi.fn() }));
    expect(run).not.toHaveBeenCalled();
  });
});
