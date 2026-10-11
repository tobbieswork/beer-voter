import { useState, useRef, KeyboardEvent, ClipboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LockKeyhole, AlertCircle, KeyRound } from 'lucide-react';
import { Modal, Button } from './ui';

interface PartyPinModalProps {
  eventId: string;
  eventTitle?: string;
  onSuccess: (pinToken: string) => void;
  onBack: () => void;
}

export default function PartyPinModal({
  eventId,
  eventTitle,
  onSuccess,
  onBack,
}: PartyPinModalProps) {
  const { t, i18n } = useTranslation();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setError('');
    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
    if (next.every((d) => d !== '') && next.join('').length === 6) {
      verifyPin(next.join(''));
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setDigits(pasted.split(''));
      inputRefs.current[5]?.focus();
      verifyPin(pasted);
    }
    e.preventDefault();
  };

  const verifyPin = async (pin: string) => {
    setIsChecking(true);
    setError('');
    try {
      const res = await fetch(`/api/events/${eventId}/verify-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (data.valid) {
        onSuccess(data.pinToken);
      } else {
        setError(t('party_pin.error_invalid'));
        setDigits(['', '', '', '', '', '']);
        setTimeout(() => inputRefs.current[0]?.focus(), 50);
      }
    } catch {
      setError(
        i18n.language === 'en'
          ? 'Connection error. Please try again!'
          : 'Lỗi kết nối. Vui lòng thử lại!'
      );
    } finally {
      setIsChecking(false);
    }
  };

  const handleSubmit = () => {
    const pin = digits.join('');
    if (pin.length !== 6) {
      setError(
        i18n.language === 'en' ? 'Please enter all 6 digits!' : 'Vui lòng nhập đủ 6 chữ số!'
      );
      return;
    }
    verifyPin(pin);
  };

  return (
    <Modal
      isOpen={true}
      onClose={onBack}
      maxWidth="sm"
      title={
        <div className="flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-primary-container text-primary flex items-center justify-center shadow-sm mb-3">
            <LockKeyhole className="w-7 h-7" />
          </div>
          <span>{t('party_pin.title')}</span>
        </div>
      }
      description={
        eventTitle ? (
          <>
            <strong>{eventTitle}</strong>
            <br />
            {t('party_pin.subtitle')}
          </>
        ) : (
          t('party_pin.subtitle')
        )
      }
    >
      <div className="text-center">
        {error && (
          <div className="rounded-xl border border-[rgba(186,26,26,0.3)] bg-[rgba(186,26,26,0.1)] p-3 text-sm font-medium text-red mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mb-6 mt-2 flex justify-center gap-1.5 sm:gap-2.5">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputRefs.current[i] = el;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={d}
              onChange={(e) => handleDigitChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              className="h-12 w-9 sm:h-14 sm:w-12 rounded-xl border-2 border-glass bg-white shadow-sm text-2xl sm:text-3xl font-bold text-text-primary text-center outline-none transition-all duration-200 focus:border-gold focus:ring-2 focus:ring-[rgba(184,98,0,0.15)] disabled:opacity-50"
              disabled={isChecking}
              aria-label={`Digit ${i + 1} of 6-digit PIN`}
            />
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <Button
            variant="primary"
            className="w-full justify-center min-h-[48px]"
            onClick={handleSubmit}
            isLoading={isChecking}
            disabled={isChecking || digits.some((d) => d === '')}
            leftIcon={<KeyRound className="w-4 h-4 mr-0.5 shrink-0" />}
          >
            {t('party_pin.submit')}
          </Button>
          <Button
            variant="secondary"
            className="w-full justify-center"
            onClick={onBack}
            disabled={isChecking}
          >
            {t('party_pin.cancel')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
