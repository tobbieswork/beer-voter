import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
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

  it('switches between Lounge and My Events correctly filtering to exactly the hosted and visited events', () => {
    // Setup visited events in storage
    localStorage.setItem(
      'beervote_visited_events',
      JSON.stringify(['ev_2_visited', 'ev_3_visited'])
    );

    render(
      <Dashboard
        events={mockEvents}
        onSelectEvent={vi.fn()}
        onCreateEventClick={vi.fn()}
        currentUser={mockUser}
      />
    );

    // In default "Lounge" tab: all 5 parties are visible
    expect(screen.getByText('Alice Hosted Party')).toBeInTheDocument();
    expect(screen.getByText('Visited Party A')).toBeInTheDocument();
    expect(screen.getByText('Visited Party B')).toBeInTheDocument();
    expect(screen.getByText('Unvisited Party C')).toBeInTheDocument();
    expect(screen.getByText('Unvisited Party D')).toBeInTheDocument();

    // Click "My Parties" / "Kèo Của Tôi" in the bottom dock
    const myEventsTab = screen.getByRole('button', { name: /my parties|kèo của tôi/i });
    fireEvent.click(myEventsTab);

    // US-5 scenario: Alice sees exactly the 1 hosted event and 2 visited events (3 events total)
    expect(screen.getByText('Alice Hosted Party')).toBeInTheDocument();
    expect(screen.getByText('Visited Party A')).toBeInTheDocument();
    expect(screen.getByText('Visited Party B')).toBeInTheDocument();
    expect(screen.queryByText('Unvisited Party C')).not.toBeInTheDocument();
    expect(screen.queryByText('Unvisited Party D')).not.toBeInTheDocument();

    // Dock shows "My Parties" as active
    expect(myEventsTab.className).toContain('active');

    // Switch back to "Lounge"
    const loungeTab = screen.getByRole('button', { name: /lounge/i });
    fireEvent.click(loungeTab);

    // All events are visible again
    expect(screen.getByText('Unvisited Party C')).toBeInTheDocument();
    expect(screen.getByText('Unvisited Party D')).toBeInTheDocument();
    expect(loungeTab.className).toContain('active');
  });
});
