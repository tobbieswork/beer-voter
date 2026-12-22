import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LockKeyhole, KeyRound } from 'lucide-react';
import { Card, Button, PinField } from './ui';

interface PinGateProps {
  eventId: string;
  eventTitle?: string;
  onSuccess: (pinToken: string) => void;
  onBack: () => void;
}

// Bước nhập PIN ngay trên trang kèo (không phải hộp thoại phủ lên trang trống)
export default function PinGate({ eventId, eventTitle, onSuccess, onBack }: PinGateProps) {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  // Đổi key để PinField gắn lại và tự focus ô đầu sau khi nhập sai
  const [attempt, setAttempt] = useState(0);

  const verifyPin = async (value: string) => {
    if (isChecking) return;
    setIsChecking(true);
    setError('');
    try {
      const res = await fetch(`/api/events/${eventId}/verify-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: value }),
      });
      const data = (await res.json()) as { valid?: boolean; pinToken?: string };
      if (data.valid && data.pinToken) {
        onSuccess(data.pinToken);
        return;
      }
      setError(t('party_pin.error_invalid'));
      setPin('');
      setAttempt((n) => n + 1);
    } catch {
      setError(t('party_pin.error_network'));
    } finally {
      setIsChecking(false);
    }
  };

  const handleSubmit = () => {
    if (pin.length !== 6) {
      setError(t('party_pin.error_incomplete'));
      return;
    }
    verifyPin(pin);
  };

  return (
    <section className="mx-auto w-full max-w-[420px] py-6" aria-labelledby="pin-gate-title">
      <Card className="text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-container text-primary shadow-sm"
        >
          <LockKeyhole className="h-7 w-7" />
        </div>
        <h2 id="pin-gate-title" className="mb-1 text-xl font-extrabold text-text-primary">
          {t('party_pin.title')}
        </h2>
        <p className="mb-4 text-sm text-text-secondary">
          {eventTitle && (
            <>
              <strong>{eventTitle}</strong>
              <br />
            </>
          )}
          {t('party_pin.subtitle')}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <div className="mb-6 mt-2">
            <PinField
              key={attempt}
              label={t('party_pin.label')}
              value={pin}
              onChange={(v) => {
                setPin(v);
                if (error) setError('');
              }}
              onComplete={verifyPin}
              error={error || undefined}
              disabled={isChecking}
              autoFocus
              size="lg"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Button
              type="submit"
              variant="primary"
              className="w-full justify-center min-h-[48px]"
              isLoading={isChecking}
              disabled={isChecking || pin.length !== 6}
              leftIcon={<KeyRound aria-hidden="true" className="w-4 h-4 mr-0.5 shrink-0" />}
            >
              {t('party_pin.submit')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="w-full justify-center"
              onClick={onBack}
              disabled={isChecking}
            >
              {t('party_pin.cancel')}
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
}
