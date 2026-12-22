import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NavigationDock, NavTab } from '../../src/components/NavigationDock';

const renderDock = (activeTab: NavTab, onCreateEventClick?: () => void) =>
  render(
    <MemoryRouter>
      <NavigationDock activeTab={activeTab} onCreateEventClick={onCreateEventClick} />
    </MemoryRouter>
  );

describe('NavigationDock', () => {
  it('Lounge và Kèo Của Tôi là link tới / và /mine', () => {
    renderDock('lounge');
    expect(screen.getByRole('link', { name: /lounge/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /my parties|kèo của tôi/i })).toHaveAttribute(
      'href',
      '/mine'
    );
  });

  it('đánh dấu tab đang mở bằng aria-current và class active', () => {
    renderDock('lounge');
    const lounge = screen.getByRole('link', { name: /lounge/i });
    const mine = screen.getByRole('link', { name: /my parties|kèo của tôi/i });
    expect(lounge).toHaveAttribute('aria-current', 'page');
    expect(lounge.className).toContain('active');
    expect(mine).not.toHaveAttribute('aria-current');
    expect(mine.className).not.toContain('active');
  });

  it('tab Kèo Của Tôi active khi activeTab là my-events', () => {
    renderDock('my-events');
    const mine = screen.getByRole('link', { name: /my parties|kèo của tôi/i });
    expect(mine).toHaveAttribute('aria-current', 'page');
    expect(mine.className).toContain('active');
  });

  it('nút Tạo Kèo gọi onCreateEventClick (kiểm tra danh tính ở App)', () => {
    const onCreate = vi.fn();
    renderDock('lounge', onCreate);
    fireEvent.click(screen.getByRole('button', { name: /new party|tạo kèo/i }));
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('không có nút Tạo Kèo khi không truyền onCreateEventClick', () => {
    renderDock('lounge');
    expect(screen.queryByRole('button', { name: /new party|tạo kèo/i })).not.toBeInTheDocument();
  });
});
