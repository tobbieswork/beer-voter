import { useTranslation } from 'react-i18next';
import { CheckCircle2 } from 'lucide-react';
import { PinField } from '../ui';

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
    <div className="form-section-card bg-surface border border-border-glass rounded-2xl p-4 mb-4 shadow-[0_1px_4px_rgba(119,87,78,0.06)] space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wide text-text-primary flex items-center gap-1.5 font-display mb-0">
          <span
            aria-hidden="true"
            className="w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center"
          >
            5
          </span>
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
    </div>
  );
}
