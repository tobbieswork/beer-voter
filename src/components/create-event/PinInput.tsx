import { useTranslation } from 'react-i18next';
import { CheckCircle2 } from 'lucide-react';
import { PinField } from '../ui';
import { FormSection, StepBadge } from './FormSection';

interface PinInputProps {
  pinDigits: string[];
  onChangeDigits: (digits: string[]) => void;
}

// Khối "Mã PIN bảo vệ" trong form tạo kèo; phần nhập số dùng PinField chung
export function PinInput({ pinDigits, onChangeDigits }: PinInputProps) {
  const { t } = useTranslation();
  const value = pinDigits.join('');
  const filled = pinDigits.filter((d) => d !== '').length;

  return (
    <FormSection>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-text-primary">
          <StepBadge n={5} />
          {t('create_event.pin_label')}
        </span>
        <span className="text-[11px] text-text-secondary">{t('create_event.pin_optional')}</span>
      </div>
      <div className="mt-2 flex justify-start">
        <PinField
          label={t('create_event.pin_label')}
          value={value}
          onChange={(v) => onChangeDigits(Array.from({ length: 6 }, (_, i) => v[i] ?? ''))}
        />
      </div>
      {filled > 0 && (
        <span
          role="status"
          className={`block text-[0.75rem] pt-1 ${filled === 6 ? 'text-green font-semibold flex items-center gap-1' : 'text-text-muted'}`}
        >
          {filled === 6 ? (
            <>
              <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5 text-green shrink-0" />
              <span>{t('create_event.pin_set')}</span>
            </>
          ) : (
            t('create_event.pin_missing', { count: 6 - filled })
          )}
        </span>
      )}
    </FormSection>
  );
}
