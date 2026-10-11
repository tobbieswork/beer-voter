import { useTranslation } from 'react-i18next';
import { ArrowLeft, Flame, Lock } from 'lucide-react';

interface EventHeaderProps {
  title: string;
  creatorName: string;
  status: 'voting' | 'locked';
  onBack: () => void;
}

export function EventHeader({ title, creatorName, status, onBack }: EventHeaderProps) {
  const { t, i18n } = useTranslation();

  return (
    <>
      <button className="back-link flex items-center gap-1.5" type="button" onClick={onBack}>
        <ArrowLeft className="w-4 h-4" />
        {t('event_detail.back')}
      </button>

      <div className="card-pub pb-5">
        <div className="detail-header-info">
          <h2 className="detail-title">{title}</h2>
          <div className="detail-meta-row">
            <span>
              {t('event_detail.created_by')} <strong>{creatorName}</strong>
            </span>
            <span className="dot-separator"></span>
            <span>
              {i18n.language === 'en' ? 'Status: ' : 'Trạng thái: '}{' '}
              <strong
                className={`${status === 'voting' ? 'status-voting' : 'status-locked'} inline-flex items-center gap-1`}
              >
                {status === 'voting' ? (
                  <>
                    <Flame className="w-3.5 h-3.5 text-amber-500" />
                    {t('dashboard.status_active')}
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-primary" />
                    {t('dashboard.status_locked')}
                  </>
                )}
              </strong>
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
