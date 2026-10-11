import { EventData, User } from '../types';

export type PubRankTier = 'starter' | 'bronze' | 'silver' | 'gold' | 'diamond';

export interface UserStats {
  hostedCount: number;
  joinedCount: number;
  votesCast: number;
  totalActivities: number;
  rank: PubRankTier;
}

export function computeRankTier(totalActivities: number): PubRankTier {
  if (totalActivities >= 20) return 'diamond';
  if (totalActivities >= 10) return 'gold';
  if (totalActivities >= 5) return 'silver';
  if (totalActivities >= 2) return 'bronze';
  return 'starter';
}

export function computeUserStats(
  events: EventData[],
  currentUser?: User | null,
  visitedEventIds: string[] = []
): UserStats {
  if (!currentUser) {
    const visitedCount = visitedEventIds.length;
    return {
      hostedCount: 0,
      joinedCount: visitedCount,
      votesCast: 0,
      totalActivities: visitedCount,
      rank: computeRankTier(visitedCount),
    };
  }

  let hostedCount = 0;
  let joinedCount = 0;
  let votesCast = 0;

  for (const event of events) {
    const isHost = event.creatorId === currentUser.id;
    if (isHost) {
      hostedCount++;
    }

    const userVotesInEvent = (event.votes || []).filter(
      (v) =>
        v.userId === currentUser.id ||
        (Boolean(currentUser.nickname) && v.userNickname === currentUser.nickname)
    ).length;

    votesCast += userVotesInEvent;

    const userCommentedInEvent = (event.comments || []).some(
      (c) =>
        c.userId === currentUser.id ||
        (Boolean(currentUser.nickname) && c.userNickname === currentUser.nickname)
    );

    const hasVisited = visitedEventIds.includes(event.id);

    if (!isHost && (userVotesInEvent > 0 || userCommentedInEvent || hasVisited)) {
      joinedCount++;
    }
  }

  const totalActivities = hostedCount + joinedCount + votesCast;
  const rank = computeRankTier(totalActivities);

  return {
    hostedCount,
    joinedCount,
    votesCast,
    totalActivities,
    rank,
  };
}
