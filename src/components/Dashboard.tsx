import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Beer, KeyRound, Flame, Search, Plus, Lock, AlertCircle } from 'lucide-react';
import { PubMeter } from './dashboard/PubMeter';
import { EventCard } from './dashboard/EventCard';
import { NavigationDock, NavTab } from './NavigationDock';
import { EventData, User } from '../types';
import { Card, Button } from './ui';
import { getVisitedEvents } from '../utils/storage';

interface DashboardProps {
  events: EventData[];
  onSelectEvent: (eventId: string | null) => void;
  onCreateEventClick: () => void;
  currentUser?: User | null;
}

export default function Dashboard({
  events,
  onSelectEvent,
  onCreateEventClick,
  currentUser,
}: DashboardProps) {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<NavTab>('lounge');
  const [filterStatus, setFilterStatus] = useState<'all' | 'voting' | 'locked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const formatDate = (isoStr: string) => {
    try {
      const date = new Date(isoStr);
      return date.toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'vi-VN', {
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

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pinInput.trim();
    if (!trimmed) {
      setPinError(
        i18n.language === 'en'
          ? 'Please enter a Room ID or PIN!'
          : 'Vui lòng nhập mã phòng hoặc mã PIN!'
      );
      return;
    }
    const found = events.find((ev) => ev.id === trimmed || ev.id.startsWith(trimmed));
    if (found) {
      setPinError('');
      onSelectEvent(found.id);
    } else {
      setPinError('');
      onSelectEvent(trimmed);
    }
  };

  return (
    <div className="dashboard-container pb-20">
      {/* 1. Hero Section */}
      <Card elevation="low" className="dashboard-hero-section mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="dashboard-title">
            <span className="hero-badge mb-3 inline-block">{t('dashboard.hero_tag')}</span>
            <h2 className="mb-2 text-text-primary text-3xl font-extrabold tracking-tight flex items-center gap-2">
              <Beer className="w-7 h-7 text-primary shrink-0" />
              {currentUser?.nickname
                ? i18n.language === 'en'
                  ? `Ready to cheers, ${currentUser.nickname}?`
                  : `Sẵn sàng cạn ly chưa, ${currentUser.nickname}?`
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

        {/* Quick PIN Room Entry Card */}
        <div className="quick-pin-card mt-6">
          <form
            onSubmit={handlePinSubmit}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0 shadow-sm">
                <KeyRound className="w-5 h-5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-sm text-text-primary">
                  {i18n.language === 'en'
                    ? 'Quick Join via Room ID / PIN'
                    : 'Vào nhanh bằng Mã Phòng / PIN'}
                </h4>
                <p className="text-xs text-text-secondary">
                  {i18n.language === 'en'
                    ? 'Enter the room code or PIN to jump straight in'
                    : 'Nhập mã phòng ví dụ: evt_... để vào tiệc ngay'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="text"
                placeholder={i18n.language === 'en' ? 'Room ID / PIN...' : 'Mã phòng / PIN...'}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError('');
                }}
                className="rounded-full border border-glass bg-white px-4 py-2 text-xs font-medium text-text-primary outline-none transition-colors focus:border-gold w-full sm:w-48 shadow-sm"
              />
              <Button type="submit" variant="primary" size="sm">
                {i18n.language === 'en' ? 'Join →' : 'Vào →'}
              </Button>
            </div>
          </form>
          {pinError && (
            <div className="text-xs text-red mt-2 font-medium flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{pinError}</span>
            </div>
          )}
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
          {/* Tab Filter buttons */}
          <div className="filter-tabs">
            <button
              className={`filter-tab-btn ${filterStatus === 'all' ? 'active' : ''}`}
              onClick={() => setFilterStatus('all')}
            >
              {t('dashboard.filter_all')} ({baseEvents.length})
            </button>
            <button
              className={`filter-tab-btn ${filterStatus === 'voting' ? 'active' : ''} inline-flex items-center gap-1.5`}
              onClick={() => setFilterStatus('voting')}
            >
              <Flame className="w-3.5 h-3.5 text-amber" />
              {t('dashboard.filter_voting')} (
              {baseEvents.filter((e) => e.status === 'voting').length})
            </button>
            <button
              className={`filter-tab-btn ${filterStatus === 'locked' ? 'active' : ''} inline-flex items-center gap-1.5`}
              onClick={() => setFilterStatus('locked')}
            >
              <Lock className="w-3.5 h-3.5 text-primary" />
              {t('dashboard.filter_locked')} (
              {baseEvents.filter((e) => e.status === 'locked').length})
            </button>
          </div>

          {/* Search bar input */}
          <div className="search-bar">
            <span className="search-icon">
              <Search className="w-4 h-4 text-text-muted" />
            </span>
            <input
              type="text"
              placeholder={t('dashboard.search_placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
        </div>
      </div>

      {/* 4. Events Grid list */}
      {filteredEvents.length === 0 ? (
        <Card elevation="default" className="empty-state-card text-center !py-16 !px-8">
          <div className="empty-icon mb-4 flex justify-center text-primary">
            <Beer className="w-16 h-16 animate-bounce" />
          </div>
          <h3 className="text-xl font-bold mb-2 text-text-primary">
            {searchQuery
              ? i18n.language === 'en'
                ? 'No matching gatherings found!'
                : 'Không tìm thấy kèo nhậu phù hợp!'
              : activeTab === 'my-events'
                ? t('pub_meter.no_parties_my_events')
                : t('dashboard.no_events')}
          </h3>
          <p className="text-text-secondary text-[0.95rem] mb-6 max-w-md mx-auto">
            {searchQuery
              ? i18n.language === 'en'
                ? 'Try changing keywords or status filter to find other active sessions.'
                : 'Thử thay đổi từ khóa hoặc bộ lọc để tìm được các kèo nhậu hấp dẫn khác.'
              : i18n.language === 'en'
                ? 'Be the pioneer and fire the first shot by launching a new gathering!'
                : 'Hãy là người tiên phong phát súng lệnh bằng cách tạo một kèo nhậu mới rực rỡ!'}
          </p>
          {!searchQuery && (
            <Button
              variant="primary"
              className="mx-auto"
              onClick={onCreateEventClick}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              {i18n.language === 'en' ? 'Create First Party' : 'Tạo Kèo Nhậu Đầu Tiên'}
            </Button>
          )}
        </Card>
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
      <NavigationDock
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onCreateEventClick={onCreateEventClick}
      />
    </div>
  );
}
