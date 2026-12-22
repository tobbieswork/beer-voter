import { useTranslation } from 'react-i18next';
import { ArrowLeft, Flame, Lock } from 'lucide-react';
import { Button } from '../ui';

interface EventHeaderProps {
  title: string;
  creatorName: string;
  status: 'voting' | 'locked';
  onBack: () => void;
}

export function EventHeader({ title, creatorName, status, onBack }: EventHeaderProps) {
  const { t } = useTranslation();

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="mb-2 -ml-3 text-text-secondary hover:text-gold-text"
        onClick={onBack}
        leftIcon={<ArrowLeft aria-hidden="true" className="h-4 w-4" />}
      >
        {t('event_detail.back')}
      </Button>

      <div className="mb-6 w-full rounded-[24px] border border-glass bg-bg-card p-4 shadow-glass sm:p-7">
        <h2 className="mb-2 text-[1.3rem] font-extrabold leading-tight text-text-primary sm:text-[2.2rem]">
          {title}
        </h2>
        <div className="flex flex-col gap-1 text-[0.8rem] text-text-secondary sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 sm:text-[0.9rem]">
          <span>
            {t('event_detail.created_by')} <strong>{creatorName}</strong>
          </span>
          <span aria-hidden="true" className="hidden h-1 w-1 rounded-full bg-text-muted sm:block" />
          <span>
            {t('event_detail.status_label')}
            <strong
              className={`inline-flex items-center gap-1 ${status === 'voting' ? 'text-gold-text' : 'text-green'}`}
            >
              {status === 'voting' ? (
                <>
                  <Flame aria-hidden="true" className="h-3.5 w-3.5 text-amber" />
                  {t('dashboard.status_active')}
                </>
              ) : (
                <>
                  <Lock aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
                  {t('dashboard.status_locked')}
                </>
              )}
            </strong>
          </span>
        </div>
      </div>
    </>
  );
}
