import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, MapPin, Beer, Crown, ThumbsUp } from 'lucide-react';
import { User } from '../../types';
import { formatVietnameseDateTime } from '../../utils/date';
import { getDynamicDatePresets } from '../create-event/presets';
import { Button, Card, Chip } from '../ui';
import { Avatar } from './Avatar';
import { EventOptionWithVotes } from './types';

interface EventVotingSectionProps {
  titleText: string;
  type: 'datetime' | 'location' | 'beer';
  listOptions: EventOptionWithVotes[];
  status: 'voting' | 'locked';
  currentUser: User | null;
  onVoteToggle: (optionId: string) => void;
  onAddSuggest: (type: 'datetime' | 'location' | 'beer', value: string) => void;
  // Thứ tự hiển thị trên điện thoại (xem EventDetail)
  className?: string;
}

const inputClasses =
  'min-w-0 flex-1 rounded-full border border-input bg-white px-4 py-2.5 text-base text-text-primary placeholder:text-text-muted outline-none transition-colors focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/25';

const SectionIcon = ({ type }: { type: EventVotingSectionProps['type'] }) => {
  const cls = 'h-5 w-5 shrink-0 text-primary';
  if (type === 'datetime') return <Calendar aria-hidden="true" className={cls} />;
  if (type === 'location') return <MapPin aria-hidden="true" className={cls} />;
  return <Beer aria-hidden="true" className={cls} />;
};

export function EventVotingSection({
  titleText,
  type,
  listOptions,
  status,
  currentUser,
  onVoteToggle,
  onAddSuggest,
  className = '',
}: EventVotingSectionProps) {
  const { t, i18n } = useTranslation();
  const [inputValue, setInputValue] = useState('');

  const handleAdd = () => {
    if (!inputValue.trim()) return;
    onAddSuggest(type, inputValue.trim());
    setInputValue('');
  };

  const maxVotes = Math.max(...listOptions.map((o) => o.votesCount), 0);
  const optionLabel = (value: string) =>
    type === 'datetime' ? formatVietnameseDateTime(value, i18n.language) : value;

  const suggestions: Array<{ label: string; value: string }> =
    type === 'datetime'
      ? getDynamicDatePresets({
          today: t('event_detail.suggest_dates.today'),
          tomorrow: t('event_detail.suggest_dates.tomorrow'),
          friday: t('event_detail.suggest_dates.friday'),
          saturday: t('event_detail.suggest_dates.saturday'),
        })
      : (
          t(type === 'location' ? 'event_detail.suggest_location' : 'event_detail.suggest_beer', {
            returnObjects: true,
          }) as string[]
        ).map((s) => ({ label: s, value: s }));

  return (
    <Card className={`!p-4 sm:!p-7 ${className}`}>
      <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-text-primary sm:mb-4 sm:text-[1.15rem]">
        <SectionIcon type={type} />
        <span>{titleText}</span>
      </h3>

      {/* Danh sách các đề xuất */}
      <ul className="flex flex-col gap-2 sm:gap-3">
        {listOptions.map((opt) => {
          const hasVoted = Boolean(
            currentUser && opt.votes.some((v) => v.userId === currentUser.id)
          );
          const isLeader = opt.votesCount > 0 && opt.votesCount === maxVotes;
          const proposer = opt.creatorNickname || opt.creatorName;
          const voteTitle =
            status === 'locked'
              ? t('event_detail.locked_vote_title')
              : hasVoted
                ? t('event_detail.unvote_title')
                : t('event_detail.vote_title');

          return (
            <li
              key={opt.id}
              className={`relative flex flex-col items-stretch gap-2.5 rounded-2xl border px-3.5 py-3 shadow-sm transition-colors hover:bg-bg-card-hover sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                isLeader ? 'border-glass-active bg-primary-container/40' : 'border-glass bg-white'
              }`}
            >
              {isLeader && (
                <span className="absolute -top-2 left-3 rounded-full bg-gold px-2 py-0.5 text-[0.65rem] font-bold text-white shadow-sm">
                  {t('event_detail.top1')}
                </span>
              )}
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-1.5 font-semibold text-text-primary">
                  {optionLabel(opt.value)}
                  {isLeader && (
                    <span title={t('event_detail.top_voted')} className="inline-flex items-center">
                      <Crown aria-hidden="true" className="h-4 w-4 shrink-0 text-amber" />
                    </span>
                  )}
                </span>
                <span
                  className="text-xs text-text-muted"
                  title={
                    t('event_detail.proposed_by') +
                    proposer +
                    (opt.creatorRealName
                      ? ` (${opt.creatorRealName} - ${opt.creatorUsername || opt.creatorEmail || 'Guest'})`
                      : '')
                  }
                >
                  {t('event_detail.proposed_by')}
                  <strong>{proposer}</strong>
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 sm:gap-4">
                {/* Avatar những người đã vote */}
                <div className="flex max-w-[150px] flex-wrap items-center -space-x-2 sm:max-w-none sm:flex-nowrap">
                  {opt.votes.map((v) => (
                    <Avatar
                      key={v.id}
                      name={v.userNickname || v.userName}
                      className="border-2 border-bg-secondary"
                      title={
                        `${v.userNickname || v.userName}` +
                        (v.userRealName
                          ? ` (${v.userRealName} - ${v.userUsername || v.userEmail || 'Guest'})`
                          : '')
                      }
                    />
                  ))}
                </div>

                <Button
                  variant={hasVoted ? 'primary' : 'secondary'}
                  onClick={() => onVoteToggle(opt.id)}
                  disabled={status === 'locked'}
                  aria-pressed={hasVoted}
                  aria-label={t(hasVoted ? 'event_detail.unvote_aria' : 'event_detail.vote_aria', {
                    option: optionLabel(opt.value),
                    count: opt.votesCount,
                  })}
                  title={voteTitle}
                  leftIcon={
                    hasVoted ? (
                      <Beer aria-hidden="true" className="h-4 w-4" />
                    ) : (
                      <ThumbsUp aria-hidden="true" className="h-4 w-4" />
                    )
                  }
                >
                  <span className="font-bold">{opt.votesCount}</span>
                </Button>
              </div>
            </li>
          );
        })}

        {listOptions.length === 0 && (
          <li className="py-4 text-center text-sm text-text-muted">
            {t('event_detail.no_proposals')}
          </li>
        )}
      </ul>

      {/* Ô đề xuất mới */}
      {status === 'voting' && (
        <div className="mt-4 border-t border-dashed border-glass pt-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className={inputClasses}
              aria-label={t('event_detail.propose_aria', { section: titleText.toLowerCase() })}
              type={type === 'datetime' ? 'datetime-local' : 'text'}
              placeholder={t('event_detail.propose_placeholder', {
                section: titleText.toLowerCase(),
              })}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAdd();
              }}
              maxLength={60}
            />
            <Button onClick={handleAdd} className="sm:w-auto">
              {t('event_detail.add')}
            </Button>
          </div>

          <div
            role="group"
            aria-label={`${titleText}: ${t('event_detail.suggestions')}`}
            className="mt-2 flex flex-wrap gap-1.5"
          >
            {suggestions.map((s) => (
              <Chip key={s.label} onClick={() => setInputValue(s.value)}>
                {s.label}
              </Chip>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
