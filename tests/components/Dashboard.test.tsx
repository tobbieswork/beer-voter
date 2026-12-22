import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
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
});
