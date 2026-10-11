import { useState, useRef, useEffect, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquare, Sparkles, Send } from 'lucide-react';
import { EventComment } from '../../types';
import { formatVietnameseDateTime } from '../../utils/date';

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

interface EventCommentFeedProps {
  comments: EventComment[];
  onAddComment: (text: string) => void;
}

export function EventCommentFeed({ comments, onAddComment }: EventCommentFeedProps) {
  const { t, i18n } = useTranslation();
  const [commentText, setCommentText] = useState('');
  const commentsEndRef = useRef<HTMLDivElement | null>(null);
  const prevCommentsLengthRef = useRef(comments.length);

  useEffect(() => {
    if (comments.length > prevCommentsLengthRef.current) {
      if (commentsEndRef.current) {
        commentsEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }
    prevCommentsLengthRef.current = comments.length;
  }, [comments.length]);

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

  const getQuickChats = () => {
    if (i18n.language === 'en') {
      return [
        { text: '🍺 Bottoms up, partners!', label: '🍺 Bottoms up!' },
        { text: '💸 First round is on me! 😂', label: '💸 First round!' },
        { text: '🐔 Whoever backs out is a chicken!', label: '🐔 Back out is chicken!' },
        { text: '⏰ Be on time, late penalty is 1 drink!', label: '⏰ Penalty for late!' },
        { text: "🤤 Craving goat hotpot, let's go!", label: '🤤 Craving goat!' },
        { text: "🚗 Don't drink and drive, book a Grab! 🚕", label: '🚗 Grab back home!' },
        { text: "💸 Let's split the bill equally! 🤝", label: '💸 Split bill!' },
        { text: '🦐 Just eating snacks, no alcohol! 🍗', label: '🦐 Just snacks!' },
        { text: '🎤 Second round at Karaoke! 🎶', label: '🎤 Karaoke!' },
      ];
    }
    return [
      { text: '🍺 Kèo này tới bến luôn nha anh em!', label: '🍺 Tới bến luôn!' },
      { text: '💸 Kèo này mình mời... ly đầu tiên nhé! 😉', label: '💸 Mời ly đầu!' },
      { text: '🐶 Đứa nào bàn lùi hoặc bùng làm cún nhé!', label: '🐶 Bùng làm cún!' },
      { text: '⏰ Đi đúng giờ nha, trễ phạt 1 ly!', label: '⏰ Phạt trễ giờ!' },
      { text: '🤤 Thèm lẩu quá, triển quán dê thôi!', label: '🤤 Thèm lẩu dê!' },
      { text: '🚗 Uống không lái, bắt Grab nha! 🚕', label: '🚗 Uống không lái!' },
      { text: '💸 Campuchia chia tiền đều nhé anh em! 🤝', label: '💸 Campuchia chia tiền!' },
      { text: '🦐 Cho xin một slot phá mồi thôi nha! 🍗', label: '🦐 Chỉ phá mồi!' },
      { text: '🎤 Làm tí tăng hai Karaoke hát hò tưng bừng đê! 🎶', label: '🎤 Tăng hai Karaoke!' },
    ];
  };

  const handleSendComment = (e: FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(commentText.trim());
    setCommentText('');
  };

  const handleQuickChat = (text: string) => {
    onAddComment(text);
  };

  return (
    <div className="card-pub">
      <h4 className="section-card-title flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-primary shrink-0" />
        <span>{t('event_detail.comments_title', { count: comments.length })}</span>
      </h4>

      {/* Danh sách bình luận */}
      <div className="comments-stream">
        {comments.map((c) => (
          <div key={c.id} className="comment-bubble">
            <div
              className="comment-avatar"
              style={{
                backgroundColor: getAvatarColor(c.userNickname || c.userName),
              }}
            >
              {getInitial(c.userNickname || c.userName)}
            </div>
            <div className="comment-content">
              <div className="comment-header">
                <span className="comment-author">
                  {c.userNickname || c.userName}
                  {c.userRole === 'creator' && (
                    <span className="comment-host-badge">
                      {i18n.language === 'en' ? 'Host' : 'Chủ kèo'}
                    </span>
                  )}
                </span>
                <span className="comment-time">
                  {formatVietnameseDateTime(c.createdAt, i18n.language)}
                </span>
              </div>
              <div className="comment-text">{c.content}</div>
            </div>
          </div>
        ))}
        {comments.length === 0 && (
          <div className="empty-state-text py-8 px-4 text-center">
            {t('event_detail.no_comments')}
          </div>
        )}
        <div ref={commentsEndRef} />
      </div>

      {/* Chat nhanh / Bàn lùi tags */}
      <div className="quick-chats-container">
        <div className="quick-chats-title flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>
            {i18n.language === 'en' ? 'Quick message suggestion:' : 'Gõ nhanh lời gạ gẫm:'}
          </span>
        </div>
        <div className="quick-chats-grid">
          {getQuickChats().map((qc, idx) => (
            <button key={idx} className="quick-chat-tag" onClick={() => handleQuickChat(qc.text)}>
              {qc.label}
            </button>
          ))}
        </div>
      </div>

      {/* Form gửi bình luận */}
      <form onSubmit={handleSendComment} className="comment-form">
        <input
          type="text"
          placeholder={t('event_detail.comment_placeholder')}
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          maxLength={200}
          required
        />
        <button type="submit" className="btn-send flex items-center gap-1.5">
          <Send className="w-3.5 h-3.5" />
          <span>{t('event_detail.comment_submit')}</span>
        </button>
      </form>
    </div>
  );
}
