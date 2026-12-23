import { useTranslation } from 'react-i18next';
import {
  PartyPopper,
  Beer,
  Lock,
  Users,
  Crown,
  Calendar,
  Trophy,
  CalendarPlus,
  MapPin,
  ExternalLink,
  Flame,
  Copy,
  Receipt,
  Share2,
  Unlock,
} from 'lucide-react';
import { EventData, User } from '../../types';
import { formatVietnameseDateTime } from '../../utils/date';
import { Button } from '../ui';

interface EventLockedBannerProps {
  eventData: EventData;
  currentUser: User | null;
  onCopySummary: () => void;
  onCopyLink: () => void;
  onOpenBillSplitter: () => void;
  onUnlock: () => void;
}

export function EventLockedBanner({
  eventData,
  currentUser,
  onCopySummary,
  onCopyLink,
  onOpenBillSplitter,
  onUnlock,
}: EventLockedBannerProps) {
  const { t, i18n } = useTranslation();

  const getGoogleCalendarUrl = () => {
    if (!eventData?.finalDateTime) return '#';
    try {
      const start = new Date(eventData.finalDateTime);
      const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
      const fmt = (d: Date) => d.toISOString().replace(/-|:|\.\d\d\d/g, '');
      const dates = `${fmt(start)}/${fmt(end)}`;
      const details = encodeURIComponent(
        t('event_detail.calendar_details', {
          title: eventData.title,
          place: eventData.finalLocation || '',
          beer: eventData.finalBeerStyle || '',
        })
      );
      return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(eventData.title)}&dates=${dates}&location=${encodeURIComponent(eventData.finalLocation || '')}&details=${details}`;
    } catch {
      return '#';
    }
  };

  const getGoogleMapsUrl = () => {
    if (!eventData?.finalLocation) return '#';
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(eventData.finalLocation)}`;
  };

  return (
    <div className="animate-fade-in mb-6 flex flex-col gap-3 rounded-[20px] border border-glass bg-bg-secondary p-4 shadow-sm sm:gap-4 sm:px-6 sm:py-5">
      {/* Header trạng thái */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-border-glass pb-3">
        <div>
          <span className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase tracking-wide">
            <PartyPopper className="w-4 h-4 text-primary shrink-0" />{' '}
            {t('event_detail.banner_title')}
          </span>
          <h2 className="text-xl sm:text-2xl font-bold font-display text-text-primary mt-1 flex items-center gap-2">
            <span>{eventData.title}</span>
            <Beer className="w-5 h-5 text-primary shrink-0" />
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary-container text-primary text-xs font-bold shadow-sm whitespace-nowrap">
            <Lock className="w-3.5 h-3.5" /> {t('event_detail.banner_locked')}
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-glass bg-bg-card text-text-secondary text-xs font-bold">
            <Users className="w-3.5 h-3.5" />
            {t('event_detail.banner_unanimous')}
          </span>
        </div>
      </div>

      <div className="text-xs text-text-secondary flex items-center gap-2">
        <span className="flex items-center gap-1">
          <Crown className="w-3.5 h-3.5 text-gold-text shrink-0" />{' '}
          <strong className="text-text-primary">{eventData.creatorName}</strong>{' '}
          {t('event_detail.banner_host_locked')}
        </span>
      </div>

      {/* Bộ ba Quán Quân */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] sm:gap-4">
        {/* Quán Quân 1: Thời Gian */}
        <div className="rounded-[14px] border border-glass bg-white px-3 py-2 shadow-sm sm:px-4 sm:py-3 flex flex-col justify-between gap-2.5">
          <div>
            <div className="mb-1 text-xs uppercase text-text-secondary flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold">
                <Calendar className="w-4 h-4 text-primary shrink-0" />
                {t('create_event.target_time_label')}
              </span>
              <span className="text-[10px] font-bold bg-surface-container text-primary px-2 py-0.5 rounded-full flex items-center gap-1">
                <Trophy className="w-3 h-3 text-gold-text" />
                {t('event_detail.winner_time')}
              </span>
            </div>
            <div className="mt-1 text-[0.85rem] font-semibold text-text-primary sm:text-[0.95rem]">
              {formatVietnameseDateTime(eventData.finalDateTime, i18n.language)}
            </div>
          </div>
          <a
            href={getGoogleCalendarUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-3 rounded-full bg-surface-container hover:bg-primary-container text-primary text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-center no-underline"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>{t('event_detail.add_calendar')}</span>
          </a>
        </div>

        {/* Quán Quân 2: Địa Điểm */}
        <div className="rounded-[14px] border border-glass bg-white px-3 py-2 shadow-sm sm:px-4 sm:py-3 flex flex-col justify-between gap-2.5">
          <div>
            <div className="mb-1 text-xs uppercase text-text-secondary flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold">
                <MapPin className="w-4 h-4 text-text-secondary shrink-0" />
                {t('event_detail.option_types.location')}
              </span>
              <span className="text-[10px] font-bold bg-surface-container text-primary px-2 py-0.5 rounded-full flex items-center gap-1">
                <Trophy className="w-3 h-3 text-gold-text" />
                {t('event_detail.winner_place')}
              </span>
            </div>
            <div className="mt-1 text-[0.85rem] font-semibold text-text-primary sm:text-[0.95rem]">
              {eventData.finalLocation}
            </div>
          </div>
          <a
            href={getGoogleMapsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-3 rounded-full bg-surface-container hover:bg-primary-container text-text-secondary text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-center no-underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t('event_detail.open_maps')}</span>
          </a>
        </div>

        {/* Quán Quân 3: Bia */}
        <div className="rounded-[14px] border border-glass bg-white px-3 py-2 shadow-sm sm:px-4 sm:py-3 flex flex-col justify-between gap-2.5">
          <div>
            <div className="mb-1 text-xs uppercase text-text-secondary flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold">
                <Beer className="w-4 h-4 text-gold-text shrink-0" />
                {t('event_detail.option_types.beer')}
              </span>
              <span className="text-[10px] font-bold bg-surface-container text-primary px-2 py-0.5 rounded-full flex items-center gap-1">
                <Trophy className="w-3 h-3 text-gold-text" />
                {t('event_detail.winner_beer')}
              </span>
            </div>
            <div className="mt-1 text-[0.85rem] font-semibold text-text-primary sm:text-[0.95rem]">
              {eventData.finalBeerStyle}
            </div>
          </div>
          <div className="text-xs text-primary font-medium py-1.5 px-3 rounded-full bg-surface-container flex items-center justify-center gap-1">
            <Flame className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{t('event_detail.ready_cheers')}</span>
          </div>
        </div>
      </div>

      {/* Action Bar nhanh */}
      <div className="flex flex-col sm:flex-row items-center gap-2 pt-2 border-t border-glass">
        <Button
          variant="primary"
          className="w-full sm:flex-1 justify-center min-h-[44px] text-sm"
          onClick={onCopySummary}
          icon={<Copy className="w-4 h-4" />}
        >
          {t('event_detail.copy_summary_btn')}
        </Button>
        <Button
          variant="primary"
          className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] text-xs"
          onClick={onOpenBillSplitter}
          icon={<Receipt className="w-4 h-4" />}
        >
          {t('event_detail.split_bill_btn')}
        </Button>
        <Button
          variant="secondary"
          className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] text-xs"
          onClick={onCopyLink}
          icon={<Share2 className="w-4 h-4" />}
        >
          {t('event_detail.copy_link_btn')}
        </Button>
        {Boolean(currentUser && currentUser.id === eventData.creatorId) && (
          <Button
            variant="secondary"
            className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] text-xs text-primary border-primary"
            onClick={onUnlock}
            icon={<Unlock className="w-4 h-4" />}
          >
            {t('event_detail.unlock_button')}
          </Button>
        )}
      </div>
    </div>
  );
}
