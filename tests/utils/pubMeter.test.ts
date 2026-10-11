import { describe, it, expect } from 'vitest';
import { computeRankTier, computeUserStats } from '../../src/utils/pubMeter';
import { EventData, User } from '../../src/types';

describe('pubMeter utility', () => {
  describe('computeRankTier', () => {
    it('returns starter for 0 or 1 activities', () => {
      expect(computeRankTier(0)).toBe('starter');
      expect(computeRankTier(1)).toBe('starter');
    });

    it('returns bronze for 2 to 4 activities', () => {
      expect(computeRankTier(2)).toBe('bronze');
      expect(computeRankTier(4)).toBe('bronze');
    });

    it('returns silver for 5 to 9 activities', () => {
      expect(computeRankTier(5)).toBe('silver');
      expect(computeRankTier(9)).toBe('silver');
    });

    it('returns gold for 10 to 19 activities', () => {
      expect(computeRankTier(10)).toBe('gold');
      expect(computeRankTier(19)).toBe('gold');
    });

    it('returns diamond for 20+ activities', () => {
      expect(computeRankTier(20)).toBe('diamond');
      expect(computeRankTier(50)).toBe('diamond');
    });
  });

  describe('computeUserStats', () => {
    const mockUser: User = {
      id: 'usr_1',
      nickname: 'BeerLover',
      realName: 'Alex',
      username: 'alex',
      name: 'BeerLover',
    };

    it('computes correct stats for unauthenticated user from visited events', () => {
      const stats = computeUserStats([], null, ['ev1', 'ev2', 'ev3']);
      expect(stats.hostedCount).toBe(0);
      expect(stats.joinedCount).toBe(3);
      expect(stats.votesCast).toBe(0);
      expect(stats.totalActivities).toBe(3);
      expect(stats.rank).toBe('bronze');
    });

    it('computes genuine stats matching US-6 scenario (2 hosted, 3 joined, 7 votes)', () => {
      const events: EventData[] = [
        // 2 hosted events
        {
          id: 'ev_host_1',
          title: 'Party 1',
          creatorId: 'usr_1',
          creatorName: 'BeerLover',
          status: 'voting',
          createdAt: '2026-10-10T00:00:00Z',
        },
        {
          id: 'ev_host_2',
          title: 'Party 2',
          creatorId: 'usr_1',
          creatorName: 'BeerLover',
          status: 'locked',
          createdAt: '2026-10-10T00:00:00Z',
        },
        // 3 joined events with 7 total votes cast
        {
          id: 'ev_join_1',
          title: 'Party 3',
          creatorId: 'other_user_1',
          creatorName: 'Bob',
          status: 'voting',
          createdAt: '2026-10-10T00:00:00Z',
          votes: [
            {
              id: 'v1',
              eventId: 'ev_join_1',
              optionId: 'opt1',
              userId: 'usr_1',
              userName: 'BeerLover',
              createdAt: '2026-10-10T00:00:00Z',
            },
            {
              id: 'v2',
              eventId: 'ev_join_1',
              optionId: 'opt2',
              userId: 'usr_1',
              userName: 'BeerLover',
              createdAt: '2026-10-10T00:00:00Z',
            },
          ],
        },
        {
          id: 'ev_join_2',
          title: 'Party 4',
          creatorId: 'other_user_2',
          creatorName: 'Charlie',
          status: 'voting',
          createdAt: '2026-10-10T00:00:00Z',
          votes: [
            {
              id: 'v3',
              eventId: 'ev_join_2',
              optionId: 'opt3',
              userId: 'usr_1',
              userName: 'BeerLover',
              createdAt: '2026-10-10T00:00:00Z',
            },
            {
              id: 'v4',
              eventId: 'ev_join_2',
              optionId: 'opt4',
              userId: 'usr_1',
              userName: 'BeerLover',
              createdAt: '2026-10-10T00:00:00Z',
            },
            {
              id: 'v5',
              eventId: 'ev_join_2',
              optionId: 'opt5',
              userId: 'usr_1',
              userName: 'BeerLover',
              createdAt: '2026-10-10T00:00:00Z',
            },
          ],
        },
        {
          id: 'ev_join_3',
          title: 'Party 5',
          creatorId: 'other_user_3',
          creatorName: 'David',
          status: 'voting',
          createdAt: '2026-10-10T00:00:00Z',
          votes: [
            {
              id: 'v6',
              eventId: 'ev_join_3',
              optionId: 'opt6',
              userId: 'usr_1',
              userName: 'BeerLover',
              createdAt: '2026-10-10T00:00:00Z',
            },
            {
              id: 'v7',
              eventId: 'ev_join_3',
              optionId: 'opt7',
              userId: 'usr_1',
              userName: 'BeerLover',
              createdAt: '2026-10-10T00:00:00Z',
            },
          ],
        },
      ];

      const stats = computeUserStats(events, mockUser);
      expect(stats.hostedCount).toBe(2);
      expect(stats.joinedCount).toBe(3);
      expect(stats.votesCast).toBe(7);
      expect(stats.totalActivities).toBe(12); // 2 + 3 + 7 = 12 -> Gold
      expect(stats.rank).toBe('gold');
    });
  });
});
