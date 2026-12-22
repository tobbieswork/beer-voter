import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Flame, Settings, Lock, Unlock, Eye, EyeOff, Trash2 } from 'lucide-react';
import Countdown from '../Countdown';
import { EventData, User } from '../../types';
import { Button, Card, IconButton } from '../ui';

interface EventSidebarProps {
  eventData: EventData;
  currentUser: User | null;
  onOpenLockModal: () => void;
  onUnlock: () => void;
  onConfirmDelete: () => void;
}

// Cột phụ: đếm ngược / lời mời + bảng điều khiển của chủ kèo.
// `contents` trên điện thoại để hai khối xen kẽ đúng thứ tự với các mục vote (xem EventDetail).
export function EventSidebar({
  eventData,
  currentUser,
  onOpenLockModal,
  onUnlock,
  onConfirmDelete,
}: EventSidebarProps) {
  const { t } = useTranslation();
  const [showPartyPin, setShowPartyPin] = useState(false);

  const { status } = eventData;
  const isCreator = Boolean(currentUser && currentUser.id === eventData.creatorId);
  const hostName = eventData.creatorNickname || eventData.creatorName;

  return (
    <div className="contents md:sticky md:top-[5.5rem] md:flex md:flex-col md:gap-6 md:self-start">
      {/* 1. Đếm ngược / lời kêu gọi */}
      <div className="order-2 md:order-none">
        {status === 'locked' && eventData.finalDateTime ? (
          <Countdown key={eventData.finalDateTime} targetDate={eventData.finalDateTime} />
        ) : (
          <Card className="text-center !p-6">
            <div className="mb-2 flex justify-center">
              <Flame aria-hidden="true" className="h-10 w-10 text-amber" />
            </div>
            <h3 className="mb-2 text-[0.9rem] font-bold uppercase text-gold-text">
              {t('event_detail.invite_title')}
            </h3>
            <p className="text-[0.85rem] text-text-secondary">{t('event_detail.invite_body')}</p>
          </Card>
        )}
      </div>

      {/* 2. Bảng điều khiển */}
      <Card className="order-3 !p-4 sm:!p-7 md:order-none">
        <h3 className="mb-3.5 flex items-center gap-2 text-base font-bold text-text-primary">
          <Settings aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
          <span>{t('event_detail.control_panel')}</span>
        </h3>

        <div className="flex flex-col gap-3">
          {isCreator ? (
            <>
              {eventData.partyPin && (
                <div className="flex items-center justify-between rounded-xl border border-gold bg-primary-container/40 px-4 py-3">
                  <span className="flex items-center gap-1.5 text-[0.85rem] text-gold-text">
                    <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                    {t('event_detail.pin_required')}:
                  </span>
                  <div className="flex items-center gap-1">
                    <strong className="font-mono text-xl tracking-widest text-gold-text">
                      {showPartyPin ? eventData.partyPin : '••••••'}
                    </strong>
                    <IconButton
                      label={showPartyPin ? t('event_detail.hide_pin') : t('event_detail.show_pin')}
                      icon={showPartyPin ? <EyeOff /> : <Eye />}
                      aria-pressed={showPartyPin}
                      onClick={() => setShowPartyPin(!showPartyPin)}
                    />
                  </div>
                </div>
              )}
              {status === 'voting' && (
                <Button
                  variant="danger"
                  className="w-full"
                  onClick={onOpenLockModal}
                  leftIcon={<Lock aria-hidden="true" className="h-4 w-4" />}
                >
                  {t('event_detail.lock_button')}
                </Button>
              )}
              {status === 'locked' && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={onUnlock}
                  leftIcon={<Unlock aria-hidden="true" className="h-4 w-4" />}
                >
                  {t('event_detail.unlock_button')}
                </Button>
              )}
              <Button
                variant="outline-danger"
                className="w-full"
                onClick={onConfirmDelete}
                leftIcon={<Trash2 aria-hidden="true" className="h-4 w-4 shrink-0" />}
              >
                {t('event_detail.delete_button')}
              </Button>
            </>
          ) : (
            <p className="flex items-center justify-center gap-1.5 rounded-xl border border-glass bg-bg-secondary px-3 py-3 text-center text-sm text-text-secondary">
              <Lock
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 ${status === 'voting' ? 'text-amber' : 'text-primary'}`}
              />
              {status === 'voting' ? (
                <span>
                  {t('event_detail.only_host_prefix')}
                  <strong>
                    {hostName} ({t('event_detail.host_word')})
                  </strong>{' '}
                  {t('event_detail.only_host_suffix')}
                </span>
              ) : (
                <span>{t('event_detail.already_locked')}</span>
              )}
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
