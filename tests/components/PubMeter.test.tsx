import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { PubMeter } from '../../src/components/dashboard/PubMeter';
import { EventData, User } from '../../src/types';

describe('PubMeter Component', () => {
  const mockUser: User = {
    id: 'usr_1',
    nickname: 'Bợm Nhậu',
    realName: 'Alex',
    username: 'alex',
    name: 'Bợm Nhậu',
  };

  const mockEvents: EventData[] = [
    // 2 hosted
    {
      id: 'e1',
      title: 'Party 1',
      creatorId: 'usr_1',
      creatorName: 'Bợm Nhậu',
      status: 'voting',
      createdAt: '2026-10-10T00:00:00Z',
    },
    {
      id: 'e2',
      title: 'Party 2',
      creatorId: 'usr_1',
      creatorName: 'Bợm Nhậu',
      status: 'locked',
      createdAt: '2026-10-10T00:00:00Z',
    },
    // 3 joined with 7 votes total
    {
      id: 'e3',
      title: 'Party 3',
      creatorId: 'usr_2',
      creatorName: 'Bob',
      status: 'voting',
      createdAt: '2026-10-10T00:00:00Z',
      votes: [
        {
          id: 'v1',
          eventId: 'e3',
          optionId: 'o1',
          userId: 'usr_1',
          userName: 'Bợm Nhậu',
          createdAt: '2026-10-10T00:00:00Z',
        },
        {
          id: 'v2',
          eventId: 'e3',
          optionId: 'o2',
          userId: 'usr_1',
          userName: 'Bợm Nhậu',
          createdAt: '2026-10-10T00:00:00Z',
        },
      ],
    },
    {
      id: 'e4',
      title: 'Party 4',
      creatorId: 'usr_3',
      creatorName: 'Charlie',
      status: 'voting',
      createdAt: '2026-10-10T00:00:00Z',
      votes: [
        {
          id: 'v3',
          eventId: 'e4',
          optionId: 'o3',
          userId: 'usr_1',
          userName: 'Bợm Nhậu',
          createdAt: '2026-10-10T00:00:00Z',
        },
        {
          id: 'v4',
          eventId: 'e4',
          optionId: 'o4',
          userId: 'usr_1',
          userName: 'Bợm Nhậu',
          createdAt: '2026-10-10T00:00:00Z',
        },
        {
          id: 'v5',
          eventId: 'e4',
          optionId: 'o5',
          userId: 'usr_1',
          userName: 'Bợm Nhậu',
          createdAt: '2026-10-10T00:00:00Z',
        },
      ],
    },
    {
      id: 'e5',
      title: 'Party 5',
      creatorId: 'usr_4',
      creatorName: 'David',
      status: 'voting',
      createdAt: '2026-10-10T00:00:00Z',
      votes: [
        {
          id: 'v6',
          eventId: 'e5',
          optionId: 'o6',
          userId: 'usr_1',
          userName: 'Bợm Nhậu',
          createdAt: '2026-10-10T00:00:00Z',
        },
        {
          id: 'v7',
          eventId: 'e5',
          optionId: 'o7',
          userId: 'usr_1',
          userName: 'Bợm Nhậu',
          createdAt: '2026-10-10T00:00:00Z',
        },
      ],
    },
  ];

  it('renders honest user stats and dynamic rank tier without fake pints', () => {
    render(
      <PubMeter
        totalEvents={5}
        votingEvents={4}
        lockedEvents={1}
        totalVotes={7}
        currentUser={mockUser}
        events={mockEvents}
      />
    );

    // Verify honest user stats format (2 hosted • 3 joined • 7 votes)
    const statsText = screen.getByText(
      /2 hosted • 3 joined • 7 votes|2 đã tạo • 3 đã tham gia • 7 lượt vote/i
    );
    expect(statsText).toBeInTheDocument();

    // Verify dynamic computed rank (Gold tier: 2 + 3 + 7 = 12 >= 10)
    const rankBadge = screen.getByText(/Gold Drinker|Bợm Nhậu Vàng/i);
    expect(rankBadge).toBeInTheDocument();

    // Verify made-up "pints" is NOT present
    expect(screen.queryByText(/pints/i)).not.toBeInTheDocument();
  });
});
