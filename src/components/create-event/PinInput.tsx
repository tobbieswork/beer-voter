import { useRef, KeyboardEvent, ClipboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2 } from 'lucide-react';

interface PinInputProps {
  pinDigits: string[];
  onChangeDigits: (digits: string[]) => void;
}

export function PinInput({ pinDigits, onChangeDigits }: PinInputProps) {
  const { t, i18n } = useTranslation();
  const pinInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handlePinDigitChange = (index: number, val: string) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const updated = [...pinDigits];
    updated[index] = digit;
    onChangeDigits(updated);

    if (digit && index < 5) {
      pinInputRefs.current[index + 1]?.focus();
    }
  };

  const handlePinKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !pinDigits[index] && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    }
  };

  const handlePinPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasteData) return;

    const updated = [...pinDigits];
    for (let i = 0; i < 6; i++) {
      updated[i] = pasteData[i] || '';
    }
    onChangeDigits(updated);

    const nextIndex = Math.min(pasteData.length, 5);
    pinInputRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="form-section-card bg-surface border border-border-glass rounded-2xl p-4 mb-4 shadow-[0_1px_4px_rgba(119,87,78,0.06)] space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wide text-text-primary flex items-center gap-1.5 font-display mb-0">
          <span className="w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center">
            4
          </span>
          {t('create_event.pin_label')}
        </label>
        <span className="text-[11px] text-text-secondary">
          {i18n.language === 'en' ? 'Optional 6 digits' : 'Tùy chọn 6 chữ số'}
        </span>
      </div>
      <div className="flex justify-start gap-1.5 sm:gap-2 mt-2">
        {pinDigits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              pinInputRefs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            value={d}
            onChange={(e) => handlePinDigitChange(i, e.target.value)}
            onKeyDown={(e) => handlePinKeyDown(i, e)}
            onPaste={handlePinPaste}
            className="h-11 w-9 sm:h-12 sm:w-10 rounded-lg sm:rounded-xl border border-glass bg-white shadow-[0_1px_4px_rgba(119,87,78,0.06)] text-xl sm:text-2xl font-bold text-text-primary text-center outline-none transition-all duration-200 focus:border-gold focus:bg-white focus:shadow-[0_0_0_3px_rgba(184,98,0,0.15)] disabled:opacity-50"
            aria-label={`Digit ${i + 1} of 6-digit access PIN`}
          />
        ))}
      </div>
      {pinDigits.some((d) => d !== '') && (
        <span
          className={`block text-[0.75rem] pt-1 ${pinDigits.every((d) => d !== '') ? 'text-green font-semibold flex items-center gap-1' : 'text-muted'}`}
        >
          {pinDigits.every((d) => d !== '') ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
              <span>
                {i18n.language === 'en'
                  ? 'PIN code set — only authorized partners can join!'
                  : 'Đã đặt mật khẩu — chỉ người biết mã mới vào được!'}
              </span>
            </>
          ) : i18n.language === 'en' ? (
            `Missing ${6 - pinDigits.filter((d) => d !== '').length} digits`
          ) : (
            `Còn thiếu ${6 - pinDigits.filter((d) => d !== '').length} chữ số`
          )}
        </span>
      )}
    </div>
  );
}
