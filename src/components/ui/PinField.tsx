import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export interface PinFieldProps {
  // Nhãn của cả nhóm (đọc bởi trình đọc màn hình; ẩn được bằng hideLabel)
  label: string;
  value: string;
  onChange: (value: string) => void;
  // Gọi một lần khi người dùng vừa nhập đủ số
  onComplete?: (pin: string) => void;
  length?: number;
  error?: React.ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
  hideLabel?: boolean;
  size?: 'md' | 'lg';
}

// Ô nhập mã PIN nhiều chữ số dùng chung (thay PartyPinModal + create-event/PinInput).
export const PinField: React.FC<PinFieldProps> = ({
  label,
  value,
  onChange,
  onComplete,
  length = 6,
  error,
  disabled,
  autoFocus,
  hideLabel,
  size = 'md',
}) => {
  const { t } = useTranslation();
  const errorId = `pin-${useId()}-error`;
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const commit = (next: string[]) => {
    const joined = next.join('');
    onChange(joined);
    if (joined.length === length && next.every((d) => d !== '') && onComplete) {
      onComplete(joined);
    }
  };

  const handleChange = (i: number, raw: string) => {
    const d = raw.replace(/\D/g, '').slice(-1);
    if (!d && raw !== '') return; // bỏ ký tự không phải số
    const next = [...digits];
    next[i] = d;
    // Giữ chuỗi liền mạch: không để lỗ hổng trước vị trí đang nhập
    commit(next);
    if (d && i < length - 1) focus(i + 1);
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      e.preventDefault();
      const next = [...digits];
      next[i - 1] = '';
      commit(next);
      focus(i - 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focus(i + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    const next = Array.from({ length }, (_, i) => pasted[i] ?? '');
    commit(next);
    focus(Math.min(pasted.length, length - 1));
  };

  const box =
    size === 'lg'
      ? 'h-14 w-11 sm:w-12 text-2xl sm:text-3xl'
      : 'h-12 w-10 sm:w-11 text-xl sm:text-2xl';

  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label={label} className="flex justify-center gap-1.5 sm:gap-2">
        {hideLabel ? null : <span className="sr-only">{label}</span>}
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            maxLength={1}
            value={d}
            disabled={disabled}
            autoFocus={autoFocus && i === 0}
            data-autofocus={autoFocus && i === 0 ? true : undefined}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.target.select()}
            aria-label={t('ui.pin_digit', { n: i + 1 })}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={`${box} rounded-xl border-2 bg-white text-center font-bold text-text-primary outline-none transition-colors duration-150 focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/25 disabled:opacity-50 ${error ? 'border-red' : 'border-input'}`}
          />
        ))}
      </div>
      {error && (
        <p id={errorId} className="text-center text-sm font-medium text-red">
          {error}
        </p>
      )}
    </div>
  );
};
