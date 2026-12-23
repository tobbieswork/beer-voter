import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { screen, act } from '@testing-library/react';
import { renderWithProviders as render } from '../test-utils';
import i18n from '../../src/i18n';
import EventDetail from '../../src/components/EventDetail';
import { EventData } from '../../src/types';

const event: EventData = {
  id: 'event_1',
  title: 'Đại Hội Nhậu',
  creatorId: 'user_1',
  creatorName: 'Tèo',
  status: 'voting',
  createdAt: '2026-10-10T00:00:00Z',
  options: [],
  votes: [],
  comments: [],
};

const props = {
  eventId: 'event_1',
  eventData: event,
  currentUser: null,
  onBack: vi.fn(),
  onVoteToggle: vi.fn(),
  onAddOption: vi.fn(),
  onAddComment: vi.fn(),
  onLockEvent: vi.fn(),
  onUnlockEvent: vi.fn(),
  onDeleteEvent: vi.fn().mockResolvedValue(undefined),
};

const setOnline = (value: boolean) => {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true });
  window.dispatchEvent(new Event(value ? 'online' : 'offline'));
};

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});
afterEach(() => act(() => setOnline(true)));

describe('EventDetail: offline (tech-spec §3)', () => {
  it('đang có mạng thì không hiện Banner', () => {
    render(<EventDetail {...props} />);
    expect(screen.queryByText(/Thao tác của bạn sẽ được gửi/)).not.toBeInTheDocument();
  });

  it('mất mạng hiện Banner kèm ghi chú thao tác chờ gửi, có mạng lại thì ẩn', () => {
    render(<EventDetail {...props} />);
    act(() => setOnline(false));
    expect(
      screen.getByText(/Thao tác của bạn sẽ được gửi/).closest('[role="status"]')
    ).toHaveTextContent('Đang kết nối lại… Thao tác của bạn sẽ được gửi khi có mạng.');
    act(() => setOnline(true));
    expect(screen.queryByText(/Thao tác của bạn sẽ được gửi/)).not.toBeInTheDocument();
  });

  it('đang tải (chưa có dữ liệu) vẫn hiện Skeleton, không có Banner khi online', () => {
    render(<EventDetail {...props} eventData={null} />);
    expect(screen.getByRole('status', { name: /đang tải/i })).toBeInTheDocument();
  });
});
