import { EventOption, EventVote } from '../../types';

export interface EventOptionWithVotes extends EventOption {
  votes: EventVote[];
  votesCount: number;
}
