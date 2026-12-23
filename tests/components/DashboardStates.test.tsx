import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../../src/i18n';
import Dashboard from '../../src/components/Dashboard';
import { EventData } from '../../src/types';

const event: EventData = {
  id: 'ev_1',
  title: 'Kèo Có Sẵn',
  creatorId: 'u1',
  creatorName: 'An',
  status: 'voting',
  createdAt: '2026-10-10T00:00:00Z',
};

const setOnline = (value: boolean) => {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true });
  window.dispatchEvent(new Event(value ? 'online' : 'offline'));
};

const renderDashboard = (
  props: Partial<React.ComponentProps<typeof Dashboard>> & { view?: 'lounge' | 'my-events' }
) =>
  render(
    <MemoryRouter>
      <Dashboard
        events={[]}
        view="lounge"
        onSelectEvent={vi.fn()}
        onCreateEventClick={vi.fn()}
        {...props}
      />
    </MemoryRouter>
  );

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});
beforeEach(() => localStorage.clear());
afterEach(() => act(() => setOnline(true)));

describe.each(['lounge', 'my-events'] as const)('Dashboard (%s): ma trận trạng thái', (view) => {
  it('đang tải và chưa có kèo: hiện Skeleton, không hiện trạng thái rỗng', () => {
    renderDashboard({ view, loadStatus: 'loading' });
    expect(screen.getByRole('status', { name: 'Đang tải danh sách kèo' })).toBeInTheDocument();
    expect(screen.queryByText(/Tạo Kèo Nhậu Đầu Tiên/)).not.toBeInTheDocument();
  });

  it('lỗi tải: báo tại chỗ và Thử lại gọi onRetry', () => {
    const onRetry = vi.fn();
    renderDashboard({ view, loadStatus: 'error', onRetry });
    expect(screen.getByRole('heading', { name: 'Không tải được danh sách kèo' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('đã tải xong nhưng rỗng: hiện EmptyState có nút tạo kèo', () => {
    renderDashboard({ view, loadStatus: 'ready' });
    expect(screen.getByRole('button', { name: 'Tạo Kèo Nhậu Đầu Tiên' })).toBeInTheDocument();
  });

  it('mất mạng: hiện Banner', () => {
    renderDashboard({ view, loadStatus: 'ready' });
    expect(screen.queryByText('Mất kết nối. Đang kết nối lại…')).not.toBeInTheDocument();
    act(() => setOnline(false));
    expect(screen.getByText('Mất kết nối. Đang kết nối lại…')).toBeInTheDocument();
  });
});

describe('Dashboard: đã có danh sách thì không che bằng Skeleton hay lỗi', () => {
  it.each(['loading', 'error'] as const)('loadStatus=%s vẫn hiện kèo đã có', (loadStatus) => {
    renderDashboard({ events: [event], loadStatus });
    expect(screen.getByText('Kèo Có Sẵn')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
  });
});
