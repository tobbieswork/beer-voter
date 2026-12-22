import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Flame, Settings, Lock, Unlock, Eye, EyeOff, Trash2 } from 'lucide-react';
import Countdown from '../Countdown';
import { EventData, User } from '../../types';

interface EventSidebarProps {
  eventData: EventData;
  currentUser: User | null;
  onOpenLockModal: () => void;
  onUnlock: () => void;
  onConfirmDelete: () => void;
}

export function EventSidebar({
  eventData,
  currentUser,
  onOpenLockModal,
  onUnlock,
  onConfirmDelete,
}: EventSidebarProps) {
  const { t, i18n } = useTranslation();
  const [showPartyPin, setShowPartyPin] = useState(false);

  const { status } = eventData;
  const isCreator = Boolean(currentUser && currentUser.id === eventData.creatorId);

  return (
    <div className="detail-sidebar">
      {/* 1. Đếm Ngược / Lời kêu gọi */}
      {status === 'locked' && eventData.finalDateTime ? (
        <Countdown key={eventData.finalDateTime} targetDate={eventData.finalDateTime} />
      ) : (
        <div className="card-pub text-center !p-6">
          <div className="mb-2 text-primary flex justify-center">
            <Flame className="w-10 h-10 text-amber-500" />
          </div>
          <h4 className="mb-2 text-[0.9rem] font-bold uppercase text-gold-text">
            {t('event_detail.verify_creator')}
          </h4>
          <p className="text-secondary text-[0.85rem]">
            {i18n.language === 'en'
              ? 'Share the link with friends to vote on the best date, delicious spots, and chill beer styles!'
              : 'Chia sẻ link cho bạn bè để cùng vào vote địa điểm ngon, giờ đẹp và loại bia chill nhé anh em ơi!'}
          </p>
        </div>
      )}

      {/* 2. Quyền năng Admin (Chốt kèo / Chia sẻ link) */}
      <div className="card-pub">
        <h4 className="section-card-title text-[1rem] mb-3.5 flex items-center gap-2">
          <Settings className="w-4 h-4 text-primary shrink-0" />
          <span>
            {i18n.language === 'en' ? 'Gathering Control Panel' : 'Bảng Điều Khiển Sòng Nhậu'}
          </span>
        </h4>

        <div className="admin-action-box">
          {isCreator ? (
            <>
              {eventData.partyPin && (
                <div
                  className="mb-4 flex items-center justify-between"
                  style={{
                    backgroundColor: 'rgba(255, 176, 0, 0.1)',
                    border: '1px solid var(--accent-gold)',
                    borderRadius: '12px',
                    padding: '0.75rem 1rem',
                  }}
                >
                  <span className="text-[0.85rem] text-gold-text flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" /> {t('event_detail.pin_required')}:
                  </span>
                  <div className="flex items-center gap-2">
                    <strong className="text-xl tracking-widest text-gold-text font-mono">
                      {showPartyPin ? eventData.partyPin : '••••••'}
                    </strong>
                    <button
                      type="button"
                      onClick={() => setShowPartyPin(!showPartyPin)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--accent-gold)',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      title={showPartyPin ? 'Hide PIN' : 'View PIN'}
                    >
                      {showPartyPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}
              {status === 'voting' && (
                <button
                  className="btn-lock flex items-center justify-center gap-1.5"
                  onClick={onOpenLockModal}
                >
                  <Lock className="w-4 h-4" />
                  {t('event_detail.lock_button')}
                </button>
              )}
              {status === 'locked' && (
                <button
                  className="btn-secondary w-full mb-2 flex items-center justify-center gap-1.5"
                  onClick={onUnlock}
                >
                  <Unlock className="w-4 h-4" />
                  {t('event_detail.unlock_button')}
                </button>
              )}
              <button
                className="btn-outline-danger w-full flex items-center justify-center gap-1.5"
                onClick={onConfirmDelete}
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                {i18n.language === 'en' ? 'Delete This Gathering' : 'Xóa Kèo Này'}
              </button>
            </>
          ) : status === 'voting' ? (
            <div className="info-box-muted flex items-center justify-center gap-1.5">
              <Lock className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                {i18n.language === 'en' ? 'Only ' : 'Chỉ '}
                <strong>
                  {eventData.creatorNickname || eventData.creatorName} (
                  {i18n.language === 'en' ? 'Host' : 'Chủ Kèo'})
                </strong>{' '}
                {i18n.language === 'en' ? 'can finalize the gathering.' : 'mới có quyền chốt kèo.'}
              </span>
            </div>
          ) : (
            <div className="info-box-muted flex items-center justify-center gap-1.5">
              <Lock className="w-4 h-4 text-primary shrink-0" />
              <span>
                {i18n.language === 'en'
                  ? 'Gathering has been finalized.'
                  : 'Kèo nhậu đã chốt xong.'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
