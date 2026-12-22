import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Beer, Flame, CheckCircle2, ThumbsUp, Gem, Trophy, Award } from 'lucide-react';
import { Card } from '../ui';
import { EventData, User } from '../../types';
import { computeUserStats, PubRankTier } from '../../utils/pubMeter';
import { getVisitedEvents } from '../../utils/storage';

interface PubMeterProps {
  totalEvents: number;
  votingEvents: number;
  lockedEvents: number;
  totalVotes: number;
  currentUser?: User | null;
  events?: EventData[];
}

function getRankIcon(rank: PubRankTier) {
  switch (rank) {
    case 'diamond':
      return <Gem className="w-3 h-3 text-gold-text" />;
    case 'gold':
      return <Trophy className="w-3 h-3 text-gold-text" />;
    case 'silver':
    case 'bronze':
      return <Award className="w-3 h-3 text-gold-text" />;
    case 'starter':
    default:
      return <Beer className="w-3 h-3 text-gold-text" />;
  }
}

export function PubMeter({
  totalEvents,
  votingEvents,
  lockedEvents,
  totalVotes,
  currentUser,
  events,
}: PubMeterProps) {
  const { t } = useTranslation();

  const userStats = useMemo(() => {
    return computeUserStats(events || [], currentUser, getVisitedEvents());
  }, [events, currentUser]);

  return (
    <Card variant="flat" className="mb-6 !p-5">
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon">
            <Beer className="w-5 h-5 text-gold-text" />
          </span>
          <div className="stat-info">
            <span className="stat-value">{totalEvents}</span>
            <span className="stat-label">{t('dashboard.stat_total_parties', 'Tổng Số Kèo')}</span>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon">
            <Flame className="w-5 h-5 text-amber" />
          </span>
          <div className="stat-info">
            <span className="stat-value">{votingEvents}</span>
            <span className="stat-label">
              {t('dashboard.stat_active_parties', 'Đang Bình Chọn')}
            </span>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon">
            <CheckCircle2 className="w-5 h-5 text-green" />
          </span>
          <div className="stat-info">
            <span className="stat-value">{lockedEvents}</span>
            <span className="stat-label">{t('dashboard.stat_locked_parties', 'Kèo Đã Chốt')}</span>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon">
            <ThumbsUp className="w-5 h-5 text-gold-text" />
          </span>
          <div className="stat-info">
            <span className="stat-value">{totalVotes}</span>
            <span className="stat-label">{t('event_detail.votes', 'Lượt Bình Chọn')}</span>
          </div>
        </div>
      </div>

      {/* Pub Meter Banner */}
      <div className="pub-meter-banner mt-6 flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Beer className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs sm:text-sm">
            {`${t('pub_meter.hosted_stat', { count: userStats.hostedCount })} • ${t(
              'pub_meter.joined_stat',
              { count: userStats.joinedCount }
            )} • ${t('pub_meter.votes_stat', { count: userStats.votesCast })}`}
          </span>
        </div>
        <span className="hero-badge !m-0 !py-0.5 !px-2.5 text-xs flex items-center gap-1 self-start sm:self-auto">
          {getRankIcon(userStats.rank)}
          {`${t('pub_meter.rank_prefix')}${t(`pub_meter.ranks.${userStats.rank}`)}`}
        </span>
      </div>
    </Card>
  );
}
