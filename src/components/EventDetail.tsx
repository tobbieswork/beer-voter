import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from './ui/toastContext';
import { IdentityIntent } from '../hooks/useRequireIdentity';
import { buildOptionPayload, buildCommentPayload } from '../utils/payloads';
import { Skeleton, Banner } from './ui';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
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
  // Chưa có danh tính: giao ý định cho App (mở đăng nhập rồi làm tiếp)
  onRequireIdentity?: (intent: IdentityIntent) => void;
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
  onRequireIdentity,
}: EventDetailProps) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const isOnline = useOnlineStatus();
  const [showLockModal, setShowLockModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showBillSplitter, setShowBillSplitter] = useState(false);

  // Danh sách người tham gia tính theo Host, người vote, và người bình luận
  const eventParticipants = useMemo(() => {
    const list: Array<{ id: string; name: string }> = [];
    const seen = new Set<string>();

    if (eventData?.creatorId) {
      list.push({
        id: eventData.creatorId,
        name: eventData.creatorNickname || eventData.creatorName || t('event_detail.default_host'),
      });
      seen.add(eventData.creatorId);
    }

    (eventData?.votes || []).forEach((v) => {
      if (v.userId && !seen.has(v.userId)) {
        list.push({
          id: v.userId,
          name: v.userNickname || v.userName || t('event_detail.default_voter'),
        });
        seen.add(v.userId);
      }
    });

    (eventData?.comments || []).forEach((c) => {
      if (c.userId && !seen.has(c.userId)) {
        list.push({
          id: c.userId,
          name: c.userNickname || c.userName || t('event_detail.default_commenter'),
        });
        seen.add(c.userId);
      }
    });

    if (currentUser?.id && !seen.has(currentUser.id)) {
      list.push({
        id: currentUser.id,
        name: currentUser.nickname || currentUser.name || t('event_detail.default_me'),
      });
    }

    return list;
  }, [eventData, currentUser, t]);

  if (!eventData) {
    return (
      <div className="mx-auto w-full max-w-[720px] py-6">
        {!isOnline && <Banner tone="warning" message={t('ui.offline')} className="mb-4" />}
        <Skeleton label={t('event_detail.loading')} lines={5} />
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
    const shareUrl = `${window.location.origin}/events/${eventId}`;
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        toast.show(t('event_detail.toast_link_copied'));
      })
      .catch((err) => {
        console.error('Cannot copy link:', err);
      });
  };

  const handleCopySummary = () => {
    const shareUrl = `${window.location.origin}/events/${eventId}`;
    const formattedTime = eventData.finalDateTime
      ? formatVietnameseDateTime(eventData.finalDateTime, i18n.language)
      : '';
    const text = t('event_detail.summary_text', {
      title,
      time: formattedTime,
      place: eventData.finalLocation || '',
      beer: eventData.finalBeerStyle || '',
      url: shareUrl,
    });

    navigator.clipboard
      .writeText(text)
      .then(() => {
        toast.show(t('event_detail.toast_summary_copied'));
      })
      .catch((err) => {
        console.error('Cannot copy summary:', err);
      });
  };

  const handleSendComment = (text: string) => {
    if (!currentUser) {
      if (onRequireIdentity) onRequireIdentity({ type: 'ADD_COMMENT', eventId, content: text });
      else onAddComment(null);
      return;
    }
    onAddComment(buildCommentPayload(currentUser, eventId, text));
  };

  const handleAddSuggest = (type: 'datetime' | 'location' | 'beer', value: string) => {
    const isDuplicate = options.some(
      (o) => o.type === type && o.value.toLowerCase() === value.toLowerCase()
    );
    if (isDuplicate) {
      toast.show(t('event_detail.toast_duplicate'), { type: 'error' });
      return;
    }

    if (!currentUser) {
      if (onRequireIdentity)
        onRequireIdentity({ type: 'ADD_OPTION', eventId, optType: type, value });
      else onAddOption(null);
      return;
    }

    onAddOption(buildOptionPayload(currentUser, eventId, type, value));
  };

  const handleConfirmLock = (data: {
    finalDateTime: string;
    finalLocation: string;
    finalBeerStyle: string;
  }) => {
    if (!data.finalDateTime.trim() || !data.finalLocation.trim() || !data.finalBeerStyle.trim()) {
      toast.show(t('event_detail.toast_lock_missing'), { type: 'error' });
      return;
    }

    onLockEvent({
      eventId,
      finalDateTime: data.finalDateTime.trim(),
      finalLocation: data.finalLocation.trim(),
      finalBeerStyle: data.finalBeerStyle.trim(),
    });

    setShowLockModal(false);
    toast.show(t('event_detail.toast_locked'));
  };

  const handleUnlock = () => {
    onUnlockEvent(eventId);
    toast.show(t('event_detail.toast_unlocked'));
  };

  const handleDeleteConfirmed = async () => {
    setIsDeleting(true);
    await onDeleteEvent(eventId);
    setIsDeleting(false);
    setShowDeleteConfirm(false);
  };

  return (
    <div className="mx-auto w-full max-w-[1100px] pb-20">
      {!isOnline && (
        <Banner tone="warning" message={t('ui.offline_reconnecting')} className="mb-4" />
      )}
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

      <div className="flex flex-col gap-4 md:grid md:grid-cols-[2fr_1fr] md:items-start md:gap-6">
        <div className="contents md:flex md:flex-col md:gap-6">
          <EventVotingSection
            className="order-1 md:order-none"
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
            className="order-4 md:order-none"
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
            className="order-5 md:order-none"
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

          <EventCommentFeed
            className="order-6 md:order-none"
            comments={comments}
            onAddComment={handleSendComment}
          />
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
