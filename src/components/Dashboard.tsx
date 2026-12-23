import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Beer, KeyRound, Flame, Search, Lock, WifiOff } from 'lucide-react';
import { PubMeter } from './dashboard/PubMeter';
import { EventCard } from './dashboard/EventCard';
import { NavigationDock, NavTab } from './NavigationDock';
import { EventData, User } from '../types';
import { Card, Button, Chip, EmptyState, Skeleton, Banner } from './ui';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { EventListStatus } from '../hooks/useEventList';
import { getVisitedEvents } from '../utils/storage';

interface DashboardProps {
  events: EventData[];
  // Lounge (/) hoặc Kèo Của Tôi (/mine), do route quyết định
  view: NavTab;
  onSelectEvent: (eventId: string | null) => void;
  onCreateEventClick: () => void;
  currentUser?: User | null;
  // Trạng thái tải danh sách (mặc định đã tải xong)
  loadStatus?: EventListStatus;
  onRetry?: () => void;
}

export default function Dashboard({
  events,
  view,
  onSelectEvent,
  onCreateEventClick,
  currentUser,
  loadStatus = 'ready',
  onRetry,
}: DashboardProps) {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();
  const activeTab = view;
  const [filterStatus, setFilterStatus] = useState<'all' | 'voting' | 'locked'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const formatDate = (isoStr: string) => {
    try {
      const date = new Date(isoStr);
      return date.toLocaleDateString(t('ui.locale'), {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return isoStr;
    }
  };

  // Tính toán nhanh số liệu thống kê
  const totalEvents = events.length;
  const votingEvents = events.filter((e) => e.status === 'voting').length;
  const lockedEvents = events.filter((e) => e.status === 'locked').length;
  const totalVotes = events.reduce((sum, e) => sum + (e.votesCount || 0), 0);

  // Lọc sự kiện theo tab Kèo của tôi
  const myEvents = events.filter((event) => {
    if (currentUser) {
      if (event.creatorId === currentUser.id) return true;
      if (
        event.votes?.some(
          (v) =>
            v.userId === currentUser.id ||
            (Boolean(currentUser.nickname) && v.userNickname === currentUser.nickname)
        )
      )
        return true;
      if (
        event.comments?.some(
          (c) =>
            c.userId === currentUser.id ||
            (Boolean(currentUser.nickname) && c.userNickname === currentUser.nickname)
        )
      )
        return true;
    }
    return getVisitedEvents().includes(event.id);
  });

  const baseEvents = activeTab === 'my-events' ? myEvents : events;

  // Lọc và tìm kiếm sự kiện
  const filteredEvents = baseEvents.filter((event) => {
    const matchesFilter =
      filterStatus === 'all'
        ? true
        : filterStatus === 'voting'
          ? event.status === 'voting'
          : event.status === 'locked';
    const matchesSearch =
      searchQuery.trim() === ''
        ? true
        : event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          event.creatorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (event.id && event.id.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="dashboard-container pb-20">
      {!isOnline && <Banner tone="warning" message={t('ui.offline')} className="mb-4" />}
      {/* 1. Hero Section */}
      <Card elevation="low" className="dashboard-hero-section mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="dashboard-title">
            <span className="hero-badge mb-3 inline-block">{t('dashboard.hero_tag')}</span>
            <h2 className="mb-2 text-text-primary text-3xl font-extrabold tracking-tight flex items-center gap-2">
              <Beer className="w-7 h-7 text-primary shrink-0" />
              {currentUser?.nickname
                ? t('dashboard.hero_greeting', { name: currentUser.nickname })
                : t('dashboard.hero_title')}
            </h2>
            <p className="text-text-secondary text-[1rem] leading-relaxed">
              {t('dashboard.hero_subtitle')}
            </p>
          </div>
          <Button
            variant="primary"
            className="w-full sm:w-auto shrink-0"
            onClick={onCreateEventClick}
          >
            {t('dashboard.create_button')}
          </Button>
        </div>

        {/* Lối vào bằng mã phòng: trang /join */}
        <div className="quick-pin-card mt-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0 shadow-sm"
              >
                <KeyRound className="w-5 h-5 text-primary" />
              </div>
              <p className="min-w-0 flex-1 text-sm text-text-secondary">{t('join.link_hint')}</p>
            </div>
            <Link
              to="/join"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-input px-5 text-sm font-bold text-gold-text"
            >
              {t('join.link')}
            </Link>
          </div>
        </div>
      </Card>

      {/* 2. Micro Stats Bar & Pub Meter */}
      <PubMeter
        totalEvents={totalEvents}
        votingEvents={votingEvents}
        lockedEvents={lockedEvents}
        totalVotes={totalVotes}
        currentUser={currentUser}
        events={events}
      />

      {/* 3. Filter and Search Controls */}
      <div className="filter-controls-bar mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Bộ lọc trạng thái: nhóm nút bật/tắt */}
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={t('dashboard.filters_label')}
          >
            <Chip
              selected={filterStatus === 'all'}
              aria-pressed={filterStatus === 'all'}
              count={baseEvents.length}
              onClick={() => setFilterStatus('all')}
            >
              {t('dashboard.filter_all')}
            </Chip>
            <Chip
              selected={filterStatus === 'voting'}
              aria-pressed={filterStatus === 'voting'}
              icon={<Flame aria-hidden="true" className="w-3.5 h-3.5 text-amber" />}
              count={baseEvents.filter((e) => e.status === 'voting').length}
              onClick={() => setFilterStatus('voting')}
            >
              {t('dashboard.filter_voting')}
            </Chip>
            <Chip
              selected={filterStatus === 'locked'}
              aria-pressed={filterStatus === 'locked'}
              icon={<Lock aria-hidden="true" className="w-3.5 h-3.5 text-primary" />}
              count={baseEvents.filter((e) => e.status === 'locked').length}
              onClick={() => setFilterStatus('locked')}
            >
              {t('dashboard.filter_locked')}
            </Chip>
          </div>

          {/* Search bar input */}
          <div className="search-bar">
            <span className="search-icon">
              <Search className="w-4 h-4 text-text-muted" />
            </span>
            <input
              type="search"
              aria-label={t('dashboard.search_label')}
              placeholder={t('dashboard.search_placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
        </div>
      </div>

      {/* 4. Events Grid list */}
      {events.length === 0 && loadStatus === 'loading' ? (
        <div className="event-grid">
          {/* Chỉ thẻ đầu được đọc cho trình đọc màn hình, các thẻ còn lại chỉ để lấp chỗ */}
          <Skeleton label={t('dashboard.loading_label')} lines={4} />
          {[1, 2].map((i) => (
            <div key={i} aria-hidden="true">
              <Skeleton label={t('dashboard.loading_label')} lines={4} />
            </div>
          ))}
        </div>
      ) : events.length === 0 && loadStatus === 'error' ? (
        <div role="alert">
          <EmptyState
            icon={<WifiOff />}
            title={t('dashboard.load_error_title')}
            description={t('dashboard.load_error_message')}
            actionLabel={t('ui.retry')}
            onAction={onRetry}
          />
        </div>
      ) : filteredEvents.length === 0 ? (
        searchQuery ? (
          <EmptyState
            icon={<Search />}
            title={t('dashboard.no_match_title')}
            description={t('dashboard.no_match_desc')}
          />
        ) : (
          <EmptyState
            icon={<Beer />}
            title={
              activeTab === 'my-events'
                ? t('pub_meter.no_parties_my_events')
                : t('dashboard.no_events')
            }
            description={t('dashboard.empty_desc')}
            actionLabel={t('dashboard.create_first')}
            onAction={onCreateEventClick}
          />
        )
      ) : (
        <div className="event-grid">
          {filteredEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onSelectEvent={onSelectEvent}
              formatDate={formatDate}
            />
          ))}
        </div>
      )}

      {/* Floating Bottom Navigation Dock (Craft Pollen M3) */}
      <NavigationDock activeTab={activeTab} onCreateEventClick={onCreateEventClick} />
    </div>
  );
}
