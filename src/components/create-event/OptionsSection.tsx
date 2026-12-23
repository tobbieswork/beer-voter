import { useTranslation } from 'react-i18next';
import { Trash2, Plus } from 'lucide-react';
import { Button, Chip, IconButton } from '../ui';
import { FormSection, StepBadge } from './FormSection';

interface OptionsSectionProps {
  stepNumber: number;
  label: string;
  type: 'datetime-local' | 'text';
  placeholder: string;
  options: string[];
  presets: Array<string | { label: string; value: string }>;
  addLabel: string;
  onChangeOption: (index: number, value: string) => void;
  onRemoveOption: (index: number) => void;
  onAddOption: () => void;
  onSelectPreset: (value: string) => void;
}

const inputClasses =
  'min-w-0 flex-1 rounded-2xl border border-input bg-white px-4 py-3 text-base text-text-primary placeholder:text-text-muted outline-none transition-colors focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/25';

export function OptionsSection({
  stepNumber,
  label,
  type,
  placeholder,
  options,
  presets,
  addLabel,
  onChangeOption,
  onRemoveOption,
  onAddOption,
  onSelectPreset,
}: OptionsSectionProps) {
  const { t } = useTranslation();

  return (
    <FormSection>
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-text-primary">
          <StepBadge n={stepNumber} />
          {label}
        </h3>
        <span className="text-[11px] text-text-secondary">
          {t('create_event.multiple_allowed')}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {options.map((opt, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type={type}
              className={inputClasses}
              aria-label={options.length > 1 ? `${label} ${index + 1}` : label}
              placeholder={placeholder}
              value={opt}
              onChange={(e) => onChangeOption(index, e.target.value)}
              required={index === 0}
            />
            {options.length > 1 && (
              <IconButton
                label={t('create_event.remove_option', { label, n: index + 1 })}
                icon={<Trash2 className="text-red" />}
                onClick={() => onRemoveOption(index)}
              />
            )}
          </div>
        ))}
      </div>
      <div
        role="group"
        aria-label={`${label}: ${t('create_event.suggestions')}`}
        className="flex flex-wrap gap-2 pt-1"
      >
        {presets.map((preset, idx) => {
          const val = typeof preset === 'string' ? preset : preset.value;
          const display = typeof preset === 'string' ? preset : preset.label;
          return (
            <Chip key={idx} onClick={() => onSelectPreset(val)}>
              {display}
            </Chip>
          );
        })}
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="w-full border-dashed"
        onClick={onAddOption}
        leftIcon={<Plus aria-hidden="true" className="h-4 w-4 shrink-0" />}
      >
        {addLabel}
      </Button>
    </FormSection>
  );
}
