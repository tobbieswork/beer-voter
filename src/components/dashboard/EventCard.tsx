import { useTranslation } from 'react-i18next';
import {
  Beer,
  Flame,
  CheckCircle2,
  ThumbsUp,
  Calendar,
  MapPin,
  MessageSquare,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { EventData } from '../../types';
import { Badge, Button } from '../ui';
import { formatVietnameseDateTime } from '../../utils/date';

interface EventCardProps {
  event: EventData;
  onSelectEvent: (eventId: string) => void;
  formatDate: (isoStr: string) => string;
}

export function EventCard({ event, onSelectEvent, formatDate }: EventCardProps) {
  const { t, i18n } = useTranslation();

  return (
    <div className={`event-card ${event.status === 'locked' ? 'locked-card' : 'voting-card'}`}>
      <div className="mb-4">
        <div className="flex justify-between items-start mb-2">
          <Badge variant={event.status === 'voting' ? 'voting' : 'locked'}>
            {event.status === 'voting' ? (
              <>
                <Flame className="w-3 h-3 mr-0.5" />
                {t('dashboard.status_active')}
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3 h-3 mr-0.5" />
                {t('dashboard.status_locked')}
              </>
            )}
          </Badge>
        </div>
        <h3 className="mb-2 text-xl font-bold text-text-primary leading-snug">{event.title}</h3>
        <div className="flex flex-col gap-1 text-text-secondary text-[0.85rem]">
          <span>
            {i18n.language === 'en' ? 'Host: ' : 'Chủ sòng: '}
            <strong className="text-text-primary">{event.creatorName}</strong>
          </span>
          <span>
            {i18n.language === 'en' ? 'Date Created: ' : 'Ngày lên kèo: '}
            {formatDate(event.createdAt)}
          </span>
        </div>
      </div>

      <div className="my-4 py-3 border-t border-b border-dashed border-glass card-middle-preview">
        {event.status === 'voting' ? (
          <div className="flex items-center gap-2 italic text-text-secondary text-[0.85rem] current-status-hint">
            <Sparkles className="w-3.5 h-3.5 text-gold-text shrink-0" />
            {i18n.language === 'en'
              ? 'Partners are actively voting and proposing options...'
              : 'Anh em đang tích cực vote và đề xuất ý tưởng...'}
          </div>
        ) : (
          <div className="flex flex-col gap-2 text-[0.85rem] locked-summary-box">
            <div className="flex items-center gap-2 text-text-primary">
              <Calendar className="w-4 h-4 text-primary shrink-0" />
              <strong className="glow-text text-gold-text text-[0.85rem]">
                {formatVietnameseDateTime(event.finalDateTime, i18n.language)}
              </strong>
            </div>
            <div className="flex items-center gap-2 text-text-primary">
              <MapPin className="w-4 h-4 text-gold-text shrink-0" />
              <span className="font-semibold text-[0.85rem] text-text-primary">
                {event.finalLocation}
              </span>
            </div>
            <div className="flex items-center gap-2 text-text-primary">
              <Beer className="w-4 h-4 text-gold-text shrink-0" />
              <span className="text-[0.85rem] text-text-secondary">{event.finalBeerStyle}</span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <div className="flex gap-3 text-text-muted text-[0.85rem] stats-row">
          <span className="stat-item flex items-center gap-1">
            <ThumbsUp className="w-3.5 h-3.5 text-green" />
            {event.votesCount || 0} {i18n.language === 'en' ? 'votes' : 'vote'}
          </span>
          <span>•</span>
          <span className="stat-item flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5 text-gold-text" />
            {event.commentsCount || 0} {i18n.language === 'en' ? 'chats' : 'chat'}
          </span>
        </div>

        <Button
          variant={event.status === 'voting' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => onSelectEvent(event.id)}
          leftIcon={
            event.status === 'voting' ? (
              <ArrowRight className="w-4 h-4 mr-0.5 shrink-0" />
            ) : (
              <Calendar className="w-4 h-4 mr-0.5 shrink-0" />
            )
          }
        >
          {event.status === 'voting'
            ? i18n.language === 'en'
              ? 'Vote Now'
              : 'Vào Vote Ngay'
            : i18n.language === 'en'
              ? 'View Schedule'
              : 'Xem Lịch'}
        </Button>
      </div>
    </div>
  );
}
