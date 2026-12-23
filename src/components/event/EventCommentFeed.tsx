import { useState, useRef, useEffect, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquare, Sparkles, Send } from 'lucide-react';
import { EventComment } from '../../types';
import { formatVietnameseDateTime } from '../../utils/date';
import { Button, Card, Chip } from '../ui';
import { Avatar } from './Avatar';

interface EventCommentFeedProps {
  comments: EventComment[];
  onAddComment: (text: string) => void;
  // Thứ tự hiển thị trên điện thoại (xem EventDetail)
  className?: string;
}

interface QuickChat {
  text: string;
  label: string;
}

export function EventCommentFeed({
  comments,
  onAddComment,
  className = '',
}: EventCommentFeedProps) {
  const { t, i18n } = useTranslation();
  const [commentText, setCommentText] = useState('');
  const commentsEndRef = useRef<HTMLDivElement | null>(null);
  const prevCommentsLengthRef = useRef(comments.length);

  useEffect(() => {
    if (comments.length > prevCommentsLengthRef.current) {
      commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevCommentsLengthRef.current = comments.length;
  }, [comments.length]);

  const quickChats = t('event_detail.quick_chats', { returnObjects: true }) as QuickChat[];

  const handleSendComment = (e: FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(commentText.trim());
    setCommentText('');
  };

  return (
    <Card className={`!p-4 sm:!p-7 ${className}`}>
      <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-text-primary sm:mb-4 sm:text-[1.15rem]">
        <MessageSquare aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
        <span>{t('event_detail.comments_title', { count: comments.length })}</span>
      </h3>

      {/* Danh sách bình luận */}
      <ul className="mb-4 flex max-h-[420px] flex-col gap-3 overflow-y-auto pr-1">
        {comments.map((c) => (
          <li key={c.id} className="flex items-start gap-2.5">
            <Avatar name={c.userNickname || c.userName} size="md" />
            <div className="min-w-0 flex-1 rounded-2xl border border-glass bg-white px-3.5 py-2">
              <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-text-primary">
                  {c.userNickname || c.userName}
                  {c.userRole === 'creator' && (
                    <span className="rounded-full bg-primary-container px-2 py-0.5 text-[0.65rem] font-bold text-primary">
                      {t('event_detail.host_badge')}
                    </span>
                  )}
                </span>
                <span className="text-text-muted">
                  {formatVietnameseDateTime(c.createdAt, i18n.language)}
                </span>
              </div>
              <p className="mt-0.5 break-words text-sm text-text-primary">{c.content}</p>
            </div>
          </li>
        ))}
        {comments.length === 0 && (
          <li className="px-4 py-8 text-center text-sm text-text-muted">
            {t('event_detail.no_comments')}
          </li>
        )}
      </ul>
      <div ref={commentsEndRef} />

      {/* Chat nhanh */}
      <div className="mb-4">
        <p className="mb-2 flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase text-text-muted sm:text-xs">
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-amber" />
          <span>{t('event_detail.quick_title')}</span>
        </p>
        <div className="flex flex-wrap gap-1.5">
          {quickChats.map((qc) => (
            <Chip key={qc.label} onClick={() => onAddComment(qc.text)}>
              {qc.label}
            </Chip>
          ))}
        </div>
      </div>

      {/* Form gửi bình luận */}
      <form onSubmit={handleSendComment} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          aria-label={t('event_detail.comment_label')}
          className="min-w-0 flex-1 rounded-full border border-input bg-white px-4 py-3 text-base text-text-primary placeholder:text-text-muted outline-none transition-colors focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/25"
          placeholder={t('event_detail.comment_placeholder')}
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          maxLength={200}
          required
        />
        <Button type="submit" leftIcon={<Send aria-hidden="true" className="h-3.5 w-3.5" />}>
          {t('event_detail.comment_submit')}
        </Button>
      </form>
    </Card>
  );
}
