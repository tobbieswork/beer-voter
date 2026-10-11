import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BillSplitterModal } from './BillSplitterModal';
import { EventHeader } from './event/EventHeader';
import { EventLockedBanner } from './event/EventLockedBanner';
import { EventVotingSection } from './event/EventVotingSection';
import { EventCommentFeed } from './event/EventCommentFeed';
import { EventSidebar } from './event/EventSidebar';
import { EventLockModal } from './event/EventLockModal';
import { EventDeleteModal } from './event/EventDeleteModal';
import { EventOptionWithVotes } from './event/types';
import { formatVietnameseDateTime } from '../utils/date';
import { User, EventData, OptionPayload, CommentPayload, LockPayload } from '../types';

interface EventDetailProps {
  eventId: string;
  eventData: EventData | null;
  currentUser: User | null;
  onBack: () => void;
  onVoteToggle: (eventId: string, optionId: string, userId?: string, userName?: string) => void;
  onAddOption: (optionData: OptionPayload | null) => void;
  onAddComment: (commentData: CommentPayload | null) => void;
  onLockEvent: (lockData: LockPayload) => void;
  onUnlockEvent: (eventId: string) => void;
  onDeleteEvent: (eventId: string) => Promise<void>;
}

export default function EventDetail({
  eventId,
  eventData,
  currentUser,
  onBack,
  onVoteToggle,
  onAddOption,
  onAddComment,
  onLockEvent,
  onUnlockEvent,
  onDeleteEvent,
}: EventDetailProps) {
  const { t, i18n } = useTranslation();
  const [showLockModal, setShowLockModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [showBillSplitter, setShowBillSplitter] = useState(false);

  // Danh sách người tham gia tính theo Host, người vote, và người bình luận
  const eventParticipants = useMemo(() => {
    const list: Array<{ id: string; name: string }> = [];
    const seen = new Set<string>();

    if (eventData?.creatorId) {
      list.push({
        id: eventData.creatorId,
        name:
          eventData.creatorNickname ||
          eventData.creatorName ||
          (i18n.language === 'en' ? 'Host' : 'Chủ Sòng'),
      });
      seen.add(eventData.creatorId);
    }

    (eventData?.votes || []).forEach((v) => {
      if (v.userId && !seen.has(v.userId)) {
        list.push({
          id: v.userId,
          name: v.userNickname || v.userName || 'Dân Nhậu',
        });
        seen.add(v.userId);
      }
    });

    (eventData?.comments || []).forEach((c) => {
      if (c.userId && !seen.has(c.userId)) {
        list.push({
          id: c.userId,
          name: c.userNickname || c.userName || 'Bạn Bè',
        });
        seen.add(c.userId);
      }
    });

    if (currentUser?.id && !seen.has(currentUser.id)) {
      list.push({
        id: currentUser.id,
        name: currentUser.nickname || currentUser.name || 'Tôi',
      });
    }

    return list;
  }, [eventData, currentUser, i18n.language]);

  if (!eventData) {
    return (
      <div className="card-pub text-center" style={{ padding: '3rem' }}>
        <p>
          {i18n.language === 'en'
            ? 'Loading chill gathering details...'
            : 'Đang tải dữ liệu kèo nhậu cực chill...'}
        </p>
      </div>
    );
  }

  const { title, creatorName, status, options = [], votes = [], comments = [] } = eventData;

  // Lọc các option theo từng loại
  const getOptionsByType = (type: 'datetime' | 'location' | 'beer'): EventOptionWithVotes[] => {
    const filtered = options.filter((o) => o.type === type);
    const withVotes = filtered.map((opt) => {
      const optVotes = votes.filter((v) => v.optionId === opt.id);
      return {
        ...opt,
        votes: optVotes,
        votesCount: optVotes.length,
      };
    });
    return withVotes.sort((a, b) => {
      if (b.votesCount === a.votesCount) {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return b.votesCount - a.votesCount;
    });
  };

  const datetimeOptions = getOptionsByType('datetime');
  const locationOptions = getOptionsByType('location');
  const beerOptions = getOptionsByType('beer');

  const handleCopyLink = () => {
    const shareUrl = `${window.location.origin}/?eventId=${eventId}`;
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        setToastMsg(
          i18n.language === 'en'
            ? '🔗 Gathering link copied! Send it to your friends.'
            : '🔗 Đã sao chép link phòng! Gửi ngay cho anh em nhé.'
        );
        setTimeout(() => setToastMsg(''), 2500);
      })
      .catch((err) => {
        console.error('Cannot copy link:', err);
      });
  };

  const handleCopySummary = () => {
    const shareUrl = `${window.location.origin}/?eventId=${eventId}`;
    const formattedTime = eventData.finalDateTime
      ? formatVietnameseDateTime(eventData.finalDateTime, i18n.language)
      : '';
    const text =
      i18n.language === 'en'
        ? `🍻 GATHERING FINALIZED: ${title}!\n⏰ Time: ${formattedTime}\n📍 Venue: ${eventData.finalLocation || ''}\n🍺 Beer: ${eventData.finalBeerStyle || ''}\n👉 View details: ${shareUrl}`
        : `🍻 KÈO NHẬU ĐÃ CHỐT: ${title}!\n⏰ Thời gian: ${formattedTime}\n📍 Địa điểm: ${eventData.finalLocation || ''}\n🍺 Loại bia: ${eventData.finalBeerStyle || ''}\n👉 Vào xem chi tiết: ${shareUrl}`;

    navigator.clipboard
      .writeText(text)
      .then(() => {
        setToastMsg(
          i18n.language === 'en'
            ? '📋 Gathering summary copied! Ready to paste into chat.'
            : '📋 Đã sao chép tóm tắt kèo! Sẵn sàng gửi vào Zalo / Telegram.'
        );
        setTimeout(() => setToastMsg(''), 2500);
      })
      .catch((err) => {
        console.error('Cannot copy summary:', err);
      });
  };

  const handleSendComment = (text: string) => {
    if (!currentUser) {
      onAddComment(null);
      return;
    }
    onAddComment({
      eventId,
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      content: text,
      userNickname: currentUser.nickname || currentUser.name,
      userRealName: currentUser.realName || '',
      userEmail: currentUser.email || '',
    });
  };

  const handleAddSuggest = (type: 'datetime' | 'location' | 'beer', value: string) => {
    const isDuplicate = options.some(
      (o) => o.type === type && o.value.toLowerCase() === value.toLowerCase()
    );
    if (isDuplicate) {
      alert(
        i18n.language === 'en'
          ? 'This proposal already exists! Vote for it instead.'
          : 'Đề xuất này đã tồn tại rồi bạn ơi! Vote cho nó đi nào.'
      );
      return;
    }

    if (!currentUser) {
      onAddOption(null);
      return;
    }

    onAddOption({
      eventId,
      optType: type,
      value,
      creatorId: currentUser.id,
      creatorName: currentUser.name,
      userNickname: currentUser.nickname || currentUser.name,
      userRealName: currentUser.realName || '',
      userEmail: currentUser.email || '',
    });
  };

  const handleConfirmLock = (data: {
    finalDateTime: string;
    finalLocation: string;
    finalBeerStyle: string;
  }) => {
    if (!data.finalDateTime.trim() || !data.finalLocation.trim() || !data.finalBeerStyle.trim()) {
      alert(
        i18n.language === 'en'
          ? 'Please enter all fields to finalize the gathering!'
          : 'Vui lòng nhập đầy đủ thông tin chốt kèo nhậu!'
      );
      return;
    }

    onLockEvent({
      eventId,
      finalDateTime: data.finalDateTime.trim(),
      finalLocation: data.finalLocation.trim(),
      finalBeerStyle: data.finalBeerStyle.trim(),
    });

    setShowLockModal(false);
    setToastMsg(
      i18n.language === 'en'
        ? '🎉 Gathering finalized successfully! Countdown clock activated.'
        : '🎉 Đã chốt kèo nhậu thành công! Đồng hồ đếm ngược đã kích hoạt.'
    );
    setTimeout(() => setToastMsg(''), 3000);
  };

  const handleUnlock = () => {
    onUnlockEvent(eventId);
    setToastMsg(
      i18n.language === 'en'
        ? '🔓 Voting reopened successfully!'
        : '🔓 Đã mở lại kèo để tiếp tục bình chọn!'
    );
    setTimeout(() => setToastMsg(''), 3000);
  };

  const handleDeleteConfirmed = async () => {
    setIsDeleting(true);
    await onDeleteEvent(eventId);
    setIsDeleting(false);
    setShowDeleteConfirm(false);
  };

  return (
    <div className="event-detail-container">
      {toastMsg && <div className="toast-msg">{toastMsg}</div>}

      <EventHeader title={title} creatorName={creatorName} status={status} onBack={onBack} />

      {status === 'locked' && eventData.finalDateTime && (
        <EventLockedBanner
          eventData={eventData}
          currentUser={currentUser}
          onCopySummary={handleCopySummary}
          onCopyLink={handleCopyLink}
          onOpenBillSplitter={() => setShowBillSplitter(true)}
          onUnlock={handleUnlock}
        />
      )}

      <div className="detail-layout">
        <div className="detail-main">
          <EventVotingSection
            icon="📅"
            titleText={t('event_detail.option_types.datetime')}
            type="datetime"
            listOptions={datetimeOptions}
            status={status}
            currentUser={currentUser}
            onVoteToggle={(optId) =>
              onVoteToggle(eventId, optId, currentUser?.id, currentUser?.name)
            }
            onAddSuggest={handleAddSuggest}
          />

          <EventVotingSection
            icon="📍"
            titleText={t('event_detail.option_types.location')}
            type="location"
            listOptions={locationOptions}
            status={status}
            currentUser={currentUser}
            onVoteToggle={(optId) =>
              onVoteToggle(eventId, optId, currentUser?.id, currentUser?.name)
            }
            onAddSuggest={handleAddSuggest}
          />

          <EventVotingSection
            icon="🍻"
            titleText={t('event_detail.option_types.beer')}
            type="beer"
            listOptions={beerOptions}
            status={status}
            currentUser={currentUser}
            onVoteToggle={(optId) =>
              onVoteToggle(eventId, optId, currentUser?.id, currentUser?.name)
            }
            onAddSuggest={handleAddSuggest}
          />

          <EventCommentFeed comments={comments} onAddComment={handleSendComment} />
        </div>

        <EventSidebar
          eventData={eventData}
          currentUser={currentUser}
          onOpenLockModal={() => setShowLockModal(true)}
          onUnlock={handleUnlock}
          onConfirmDelete={() => setShowDeleteConfirm(true)}
        />
      </div>

      <EventLockModal
        isOpen={showLockModal}
        onClose={() => setShowLockModal(false)}
        defaultDateTime={datetimeOptions[0]?.value || ''}
        defaultLocation={locationOptions[0]?.value || ''}
        defaultBeerStyle={beerOptions[0]?.value || ''}
        onConfirmLock={handleConfirmLock}
      />

      <EventDeleteModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        eventTitle={title}
        isDeleting={isDeleting}
        onConfirmDelete={handleDeleteConfirmed}
      />

      <BillSplitterModal
        isOpen={showBillSplitter}
        onClose={() => setShowBillSplitter(false)}
        eventTitle={title}
        eventCode={eventId ? eventId.slice(0, 8) : 'PARTY'}
        participants={eventParticipants}
      />
    </div>
  );
}
