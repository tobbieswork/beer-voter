import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { EventData } from '../types';
import { Button, Card, TextField, Banner } from './ui';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface JoinPageProps {
  events: EventData[];
  onSelectEvent: (eventId: string) => void;
}

const MIN_CODE_LENGTH = 4;

// Trang /join: nhập mã phòng (hoặc đầu mã) để vào kèo, báo lỗi ngay tại ô nhập
export default function JoinPage({ events, onSelectEvent }: JoinPageProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const isOnline = useOnlineStatus();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isOnline) return;
    const trimmed = code.trim();
    if (!trimmed) {
      setError(t('join.error_empty'));
      return;
    }
    if (trimmed.length < MIN_CODE_LENGTH) {
      setError(t('join.error_short'));
      return;
    }
    const found = events.find((ev) => ev.id === trimmed || ev.id.startsWith(trimmed));
    if (!found) {
      setError(t('join.error_not_found'));
      return;
    }
    setError('');
    onSelectEvent(found.id);
  };

  return (
    <section className="mx-auto w-full max-w-[520px] pb-16">
      <Link
        to="/"
        className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-gold-text"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t('nav.lounge')}
      </Link>
      <Card elevation="low">
        <div className="mb-4 flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary"
          >
            <KeyRound className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold text-text-primary">{t('join.title')}</h2>
            <p className="text-sm text-text-secondary">{t('join.subtitle')}</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <TextField
            label={t('join.label')}
            placeholder={t('join.placeholder')}
            value={code}
            error={error || undefined}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => {
              setCode(e.target.value);
              setError('');
            }}
          />
          {!isOnline && <Banner tone="warning" message={t('join.offline_hint')} />}
          <Button type="submit" disabled={!isOnline} className="w-full justify-center min-h-[44px]">
            {t('join.submit')}
          </Button>
        </form>
      </Card>
    </section>
  );
}
