import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, MapPin, Beer, Crown, ThumbsUp } from 'lucide-react';
import { User } from '../../types';
import { formatVietnameseDateTime } from '../../utils/date';
import { EventOptionWithVotes } from './types';

const AVATAR_COLORS = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#10b981',
  '#06b6d4',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
];

const getInitialDatePresets = (lang: string) => {
  const getQuickDate = (daysAhead: number, hourStr = '19:30') => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${hourStr}`;
  };

  const getUpcomingDay = (dayOfWeek: number, hourStr = '19:30') => {
    const d = new Date();
    const currentDay = d.getDay();
    let daysAhead = (dayOfWeek - currentDay + 7) % 7;
    if (daysAhead === 0) daysAhead = 7;
    d.setDate(d.getDate() + daysAhead);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${hourStr}`;
  };

  if (lang === 'en') {
    return [
      { label: 'Today 🕒', value: getQuickDate(0) },
      { label: 'Tomorrow 🌅', value: getQuickDate(1) },
      { label: 'This Friday ⚡', value: getUpcomingDay(5) },
      { label: 'This Saturday 🥳', value: getUpcomingDay(6, '18:00') },
    ];
  }

  return [
    { label: 'Hôm nay 🕒', value: getQuickDate(0) },
    { label: 'Ngày mai 🌅', value: getQuickDate(1) },
    { label: 'Thứ 6 này ⚡', value: getUpcomingDay(5) },
    { label: 'Thứ 7 này 🥳', value: getUpcomingDay(6, '18:00') },
  ];
};

interface EventVotingSectionProps {
  icon: string;
  titleText: string;
  type: 'datetime' | 'location' | 'beer';
  listOptions: EventOptionWithVotes[];
  status: 'voting' | 'locked';
  currentUser: User | null;
  onVoteToggle: (optionId: string) => void;
  onAddSuggest: (type: 'datetime' | 'location' | 'beer', value: string) => void;
}

export function EventVotingSection({
  titleText,
  type,
  listOptions,
  status,
  currentUser,
  onVoteToggle,
  onAddSuggest,
}: EventVotingSectionProps) {
  const { t, i18n } = useTranslation();
  const [inputValue, setInputValue] = useState('');

  const getAvatarColor = (name: string) => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const idx = Math.abs(hash) % AVATAR_COLORS.length;
    return AVATAR_COLORS[idx];
  };

  const getInitial = (name: string) => {
    if (!name) return '?';
    return name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .charAt(0)
      .toUpperCase();
  };

  const handleAdd = () => {
    if (!inputValue.trim()) return;
    onAddSuggest(type, inputValue.trim());
    setInputValue('');
  };

  const maxVotes = Math.max(...listOptions.map((o) => o.votesCount), 0);

  return (
    <div className="card-pub">
      <h4 className="section-card-title flex items-center gap-2">
        {type === 'datetime' && <Calendar className="w-5 h-5 text-primary shrink-0" />}
        {type === 'location' && <MapPin className="w-5 h-5 text-primary shrink-0" />}
        {type === 'beer' && <Beer className="w-5 h-5 text-primary shrink-0" />}
        <span>{titleText}</span>
      </h4>

      {/* Danh sách các đề xuất */}
      <div className="options-list">
        {listOptions.map((opt) => {
          const hasVoted = Boolean(
            currentUser && opt.votes.some((v) => v.userId === currentUser.id)
          );
          const isLeader = opt.votesCount > 0 && opt.votesCount === maxVotes;

          return (
            <div
              key={opt.id}
              className={`option-item ${hasVoted ? 'voted' : ''} ${isLeader ? 'leader' : ''}`}
            >
              <div className="option-info">
                <span className="option-text flex items-center gap-1.5 flex-wrap">
                  {type === 'datetime'
                    ? formatVietnameseDateTime(opt.value, i18n.language)
                    : opt.value}
                  {isLeader && (
                    <span
                      title={i18n.language === 'en' ? 'Top voted' : 'Nhiều vote nhất'}
                      className="inline-flex items-center"
                    >
                      <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                    </span>
                  )}
                </span>
                <span
                  className="option-creator"
                  title={
                    (i18n.language === 'en' ? 'Proposed by: ' : 'Đề xuất bởi: ') +
                    `${opt.creatorNickname || opt.creatorName}` +
                    (opt.creatorRealName
                      ? ` (${opt.creatorRealName} - ${opt.creatorUsername || opt.creatorEmail || 'Guest'})`
                      : '')
                  }
                >
                  {i18n.language === 'en' ? 'Proposed by: ' : 'Đề xuất bởi: '}{' '}
                  <strong>{opt.creatorNickname || opt.creatorName}</strong>
                </span>
              </div>

              <div className="option-actions">
                {/* Danh sách avatar những người vote */}
                <div className="vote-avatars-list">
                  {opt.votes.map((v) => (
                    <div
                      key={v.id}
                      className="avatar-bubble"
                      style={{ backgroundColor: getAvatarColor(v.userNickname || v.userName) }}
                      title={
                        `${v.userNickname || v.userName}` +
                        (v.userRealName
                          ? ` (${v.userRealName} - ${v.userUsername || v.userEmail || 'Guest'})`
                          : '')
                      }
                    >
                      {getInitial(v.userNickname || v.userName)}
                    </div>
                  ))}
                </div>

                {/* Nút Upvote */}
                <button
                  className={`vote-button ${hasVoted ? 'active' : ''}`}
                  onClick={() => onVoteToggle(opt.id)}
                  disabled={status === 'locked'}
                  aria-pressed={hasVoted}
                  aria-label={t(hasVoted ? 'event_detail.unvote_aria' : 'event_detail.vote_aria', {
                    option:
                      type === 'datetime'
                        ? formatVietnameseDateTime(opt.value, i18n.language)
                        : opt.value,
                    count: opt.votesCount,
                  })}
                  title={
                    status === 'locked'
                      ? i18n.language === 'en'
                        ? 'Gathering finalized, voting disabled'
                        : 'Kèo đã chốt, không thể vote'
                      : hasVoted
                        ? i18n.language === 'en'
                          ? 'Cancel vote'
                          : 'Hủy bình chọn'
                        : i18n.language === 'en'
                          ? 'Vote'
                          : 'Bình chọn'
                  }
                >
                  <span className="vote-icon">
                    {hasVoted ? (
                      <Beer className="w-4 h-4 text-primary" />
                    ) : (
                      <ThumbsUp className="w-4 h-4" />
                    )}
                  </span>
                  <span className="vote-count">{opt.votesCount}</span>
                </button>
              </div>
            </div>
          );
        })}

        {listOptions.length === 0 && (
          <p className="empty-state-text">
            {i18n.language === 'en'
              ? 'No proposals yet for this category.'
              : 'Chưa có đề xuất nào cho mục này.'}
          </p>
        )}
      </div>

      {/* Ô Đề xuất mới */}
      {status === 'voting' && (
        <div className="pt-4">
          <div className="suggest-input-group">
            <input
              aria-label={t('event_detail.propose_aria', { section: titleText.toLowerCase() })}
              type={type === 'datetime' ? 'datetime-local' : 'text'}
              placeholder={
                i18n.language === 'en'
                  ? `Propose new ${titleText.toLowerCase()}...`
                  : `Đề xuất ${titleText.toLowerCase()} mới...`
              }
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAdd();
              }}
              maxLength={60}
            />
            <button type="button" className="btn-suggest-add" onClick={handleAdd}>
              {i18n.language === 'en' ? 'Add' : 'Thêm'}
            </button>
          </div>

          {/* Presets điền nhanh cho phần đề xuất */}
          <div className="presets-container mt-2">
            {type === 'datetime' &&
              getInitialDatePresets(i18n.language).map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="quick-chat-tag"
                  onClick={() => setInputValue(preset.value)}
                >
                  {preset.label}
                </button>
              ))}
            {type === 'location' &&
              (i18n.language === 'en'
                ? [
                    'Riverside Draft Beer 🌊',
                    'Goat Hotpot 🐐',
                    'Beer Club 🎶',
                    'Windy BBQ 💨',
                    'Late-night Snails 🐚',
                  ]
                : [
                    'Bia Hơi Bờ Sông 🌊',
                    'Quán Lẩu Dê 🐐',
                    'Beer Club 🎶',
                    'Nướng & Beer 💨',
                    'Ốc Đêm 🐚',
                  ]
              ).map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="quick-chat-tag"
                  onClick={() => setInputValue(preset)}
                >
                  {preset}
                </button>
              ))}
            {type === 'beer' &&
              (i18n.language === 'en'
                ? [
                    'Hanoi Draft Beer 🍺',
                    'IPA Craft Beer 🌾',
                    'Tiger Silver 🐯',
                    'Czech Fresh Beer 🇨🇿',
                    'Upside-down Beer 🍹',
                  ]
                : [
                    'Bia hơi Hà Nội 🍺',
                    'Bia thủ công IPA 🌾',
                    'Tiger Bạc 🐯',
                    'Bia tươi Tiệp 🇨🇿',
                    'Bia úp ngược 🍹',
                  ]
              ).map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="quick-chat-tag"
                  onClick={() => setInputValue(preset)}
                >
                  {preset}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
