import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';

interface BaseProps {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  // Hiện chữ "Tùy chọn" cạnh nhãn (không đặt required)
  optional?: boolean;
  containerClassName?: string;
  // Phần tử đặt ở mép phải ô nhập (ví dụ nút hiện/ẩn mật khẩu)
  trailing?: React.ReactNode;
}

type InputProps = BaseProps &
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'children'> & { multiline?: false };
type TextareaProps = BaseProps &
  Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'children'> & { multiline: true };

export type TextFieldProps = InputProps | TextareaProps;

const fieldClasses =
  'w-full rounded-2xl border bg-white px-4 py-3 text-base text-text-primary placeholder:text-text-muted outline-none transition-colors duration-150 focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/25 disabled:cursor-not-allowed disabled:opacity-60';

// Ô nhập có nhãn, gợi ý và lỗi gắn đúng chuẩn a11y. Dùng thay cho <input> tự viết.
export const TextField: React.FC<TextFieldProps> = (props) => {
  const { t } = useTranslation();
  const autoId = useId();
  const {
    label,
    hint,
    error,
    optional,
    containerClassName = '',
    trailing,
    className = '',
    id,
    required,
    multiline,
    ...rest
  } = props;
  const fieldId = id ?? `tf-${autoId}`;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy =
    [error ? errorId : hint ? hintId : null, rest['aria-describedby']].filter(Boolean).join(' ') ||
    undefined;

  const shared = {
    id: fieldId,
    required,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    className: `${fieldClasses} ${error ? 'border-red' : 'border-input'} ${className}`,
  };

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      <label
        htmlFor={fieldId}
        className="flex items-center justify-between gap-2 text-sm font-semibold text-text-secondary"
      >
        <span>{label}</span>
        {required && <span className="text-xs font-bold text-gold-text">{t('ui.required')}</span>}
        {!required && optional && (
          <span className="text-xs font-medium text-text-muted">{t('ui.optional')}</span>
        )}
      </label>
      {multiline ? (
        <textarea {...(rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} {...shared} />
      ) : trailing ? (
        <div className="relative flex items-center">
          <input
            {...(rest as React.InputHTMLAttributes<HTMLInputElement>)}
            {...shared}
            className={`${shared.className} pr-12`}
          />
          <span className="absolute right-1 flex items-center">{trailing}</span>
        </div>
      ) : (
        <input {...(rest as React.InputHTMLAttributes<HTMLInputElement>)} {...shared} />
      )}
      {error ? (
        <p id={errorId} className="text-sm font-medium text-red">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-sm text-text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
};
