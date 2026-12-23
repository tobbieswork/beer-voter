import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../../src/components/Dashboard';
import { EventData, User } from '../../src/types';

describe('Dashboard Component - Navigation Dock & Filtering (US-5)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const mockUser: User = {
    id: 'user_alice',
    nickname: 'Alice',
    realName: 'Alice Nguyen',
    username: 'alice',
    name: 'Alice',
  };

  const mockEvents: EventData[] = [
    // 1 hosted event by Alice
    {
      id: 'ev_1_hosted',
      title: 'Alice Hosted Party',
      creatorId: 'user_alice',
      creatorName: 'Alice',
      status: 'voting',
      createdAt: '2026-10-10T00:00:00Z',
    },
    // 2 visited events (will be stored in visited events)
    {
      id: 'ev_2_visited',
      title: 'Visited Party A',
      creatorId: 'user_bob',
      creatorName: 'Bob',
      status: 'voting',
      createdAt: '2026-10-10T00:00:00Z',
    },
    {
      id: 'ev_3_visited',
      title: 'Visited Party B',
      creatorId: 'user_charlie',
      creatorName: 'Charlie',
      status: 'locked',
      createdAt: '2026-10-10T00:00:00Z',
    },
    // 2 unvisited events by other users
    {
      id: 'ev_4_other',
      title: 'Unvisited Party C',
      creatorId: 'user_david',
      creatorName: 'David',
      status: 'voting',
      createdAt: '2026-10-10T00:00:00Z',
    },
    {
      id: 'ev_5_other',
      title: 'Unvisited Party D',
      creatorId: 'user_eve',
      creatorName: 'Eve',
      status: 'locked',
      createdAt: '2026-10-10T00:00:00Z',
    },
  ];

  const renderDashboard = (view: 'lounge' | 'my-events') =>
    render(
      <MemoryRouter>
        <Dashboard
          events={mockEvents}
          view={view}
          onSelectEvent={vi.fn()}
          onCreateEventClick={vi.fn()}
          currentUser={mockUser}
        />
      </MemoryRouter>
    );

  it('Lounge hiện cả 5 kèo', () => {
    renderDashboard('lounge');
    expect(screen.getByText('Alice Hosted Party')).toBeInTheDocument();
    expect(screen.getByText('Visited Party A')).toBeInTheDocument();
    expect(screen.getByText('Visited Party B')).toBeInTheDocument();
    expect(screen.getByText('Unvisited Party C')).toBeInTheDocument();
    expect(screen.getByText('Unvisited Party D')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /lounge/i })).toHaveAttribute('aria-current', 'page');
  });

  it('Kèo Của Tôi chỉ hiện kèo đã tạo và kèo đã ghé (US-5)', () => {
    localStorage.setItem(
      'beervote_visited_events',
      JSON.stringify(['ev_2_visited', 'ev_3_visited'])
    );
    renderDashboard('my-events');
    expect(screen.getByText('Alice Hosted Party')).toBeInTheDocument();
    expect(screen.getByText('Visited Party A')).toBeInTheDocument();
    expect(screen.getByText('Visited Party B')).toBeInTheDocument();
    expect(screen.queryByText('Unvisited Party C')).not.toBeInTheDocument();
    expect(screen.queryByText('Unvisited Party D')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /my parties|kèo của tôi/i })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('không còn ô nhập mã phòng trong Lounge; có link sang /join', () => {
    renderDashboard('lounge');
    expect(screen.queryByRole('textbox', { name: /mã phòng|room/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /mã phòng|room/i })).toHaveAttribute('href', '/join');
  });
  describe('trạng thái và bộ lọc (M3/M4)', () => {
    it('bộ lọc là nhóm nút bật/tắt, bấm "Đã khóa" chỉ còn kèo đã chốt', () => {
      renderDashboard('lounge');
      const locked = screen.getByRole('button', { name: /đã khóa|locked/i });
      expect(locked).toHaveAttribute('aria-pressed', 'false');
      fireEvent.click(locked);
      expect(locked).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByText('Visited Party B')).toBeInTheDocument();
      expect(screen.queryByText('Alice Hosted Party')).not.toBeInTheDocument();
    });

    it('ô tìm kiếm có nhãn và lọc theo tên', () => {
      renderDashboard('lounge');
      fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'unvisited party c' } });
      expect(screen.getByText('Unvisited Party C')).toBeInTheDocument();
      expect(screen.queryByText('Unvisited Party D')).not.toBeInTheDocument();
    });

    it('tìm không ra: nói rõ không có kết quả, không đưa nút tạo kèo', () => {
      renderDashboard('lounge');
      fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzz' } });
      expect(
        screen.getByRole('heading', { name: /không tìm thấy|no matching/i })
      ).toBeInTheDocument();
    });

    it('Lounge chưa có kèo: EmptyState có nút tạo kèo đầu tiên', () => {
      const onCreate = vi.fn();
      render(
        <MemoryRouter>
          <Dashboard
            events={[]}
            view="lounge"
            onSelectEvent={vi.fn()}
            onCreateEventClick={onCreate}
          />
        </MemoryRouter>
      );
      expect(
        screen.getByRole('heading', { name: /chưa có cuộc hẹn|no gatherings/i })
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /đầu tiên|first/i }));
      expect(onCreate).toHaveBeenCalled();
    });

    it('Kèo Của Tôi rỗng: nói bạn chưa có kèo nào', () => {
      render(
        <MemoryRouter>
          <Dashboard
            events={[]}
            view="my-events"
            onSelectEvent={vi.fn()}
            onCreateEventClick={vi.fn()}
          />
        </MemoryRouter>
      );
      expect(
        screen.getByRole('heading', { name: /chưa tham gia hoặc tạo|haven't|have not/i })
      ).toBeInTheDocument();
    });
  });
});
