import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import React from 'react';
import { ToastProvider } from '../../../src/components/ui/Toast';
import { useToast, TOAST_DURATION_MS } from '../../../src/components/ui/toastContext';

function Trigger({ msg, type }: { msg: string; type?: 'success' | 'error' | 'info' }) {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.show(msg, { type })}>
      show {msg}
    </button>
  );
}

const click = (name: string) => act(() => screen.getByRole('button', { name }).click());

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('hiện thông báo trong vùng aria-live và tự ẩn sau thời gian quy định', () => {
    render(
      <ToastProvider>
        <Trigger msg="Đã lưu" />
      </ToastProvider>
    );
    click('show Đã lưu');
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('Đã lưu')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS + 10));
    expect(screen.queryByText('Đã lưu')).not.toBeInTheDocument();
  });

  it('xếp hàng nhiều thông báo, cái sau không làm cái trước biến mất sớm (K-13)', () => {
    render(
      <ToastProvider>
        <Trigger msg="Một" />
        <Trigger msg="Hai" />
      </ToastProvider>
    );
    click('show Một');
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 500));
    click('show Hai');
    expect(screen.getByText('Một')).toBeInTheDocument();
    expect(screen.getByText('Hai')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(600));
    expect(screen.queryByText('Một')).not.toBeInTheDocument();
    expect(screen.getByText('Hai')).toBeInTheDocument();
  });

  it('lỗi dùng role alert để trình đọc màn hình đọc ngay', () => {
    render(
      <ToastProvider>
        <Trigger msg="Mất kết nối" type="error" />
      </ToastProvider>
    );
    click('show Mất kết nối');
    expect(screen.getByRole('alert')).toHaveTextContent('Mất kết nối');
  });

  it('bỏ thông báo trùng đang hiển thị', () => {
    render(
      <ToastProvider>
        <Trigger msg="Trùng" />
      </ToastProvider>
    );
    click('show Trùng');
    click('show Trùng');
    expect(screen.getAllByText('Trùng')).toHaveLength(1);
  });

  it('giới hạn tối đa 3 thông báo cùng lúc', () => {
    render(
      <ToastProvider>
        {['1', '2', '3', '4'].map((m) => (
          <Trigger key={m} msg={`T${m}`} />
        ))}
      </ToastProvider>
    );
    ['1', '2', '3', '4'].forEach((m) => click(`show T${m}`));
    expect(screen.queryByText('T1')).not.toBeInTheDocument();
    expect(screen.getByText('T4')).toBeInTheDocument();
  });
});
