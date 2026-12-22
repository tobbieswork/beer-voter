import { useTranslation } from 'react-i18next';
import { Trash2, Plus } from 'lucide-react';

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
  const { t, i18n } = useTranslation();

  return (
    <div className="form-section-card bg-surface border border-border-glass rounded-2xl p-4 mb-4 shadow-[0_1px_4px_rgba(119,87,78,0.06)] space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wide text-text-primary flex items-center gap-1.5 font-display mb-0">
          <span className="w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center">
            {stepNumber}
          </span>
          {label}
        </label>
        <span className="text-[11px] text-text-secondary">
          {i18n.language === 'en' ? 'Multiple allowed' : 'Có thể chọn nhiều'}
        </span>
      </div>
      <div className="options-input-list">
        {options.map((opt, index) => (
          <div key={index} className="option-input-row">
            <input
              type={type}
              aria-label={options.length > 1 ? `${label} ${index + 1}` : label}
              placeholder={placeholder}
              value={opt}
              onChange={(e) => onChangeOption(index, e.target.value)}
              required={index === 0}
            />
            {options.length > 1 && (
              <button
                type="button"
                className="btn-remove-opt flex items-center justify-center"
                onClick={() => onRemoveOption(index)}
                aria-label={t('create_event.remove_option', { label, n: index + 1 })}
              >
                <Trash2 aria-hidden="true" className="w-4 h-4 text-red" />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="presets-container pt-1">
        {presets.map((preset, idx) => {
          const val = typeof preset === 'string' ? preset : preset.value;
          const display = typeof preset === 'string' ? preset : preset.label;
          return (
            <button
              key={idx}
              type="button"
              className="quick-chat-tag"
              onClick={() => onSelectPreset(val)}
            >
              {display}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="btn-add-opt-row flex items-center justify-center"
        onClick={onAddOption}
      >
        <Plus className="w-4 h-4 mr-1.5 shrink-0" />
        <span>{addLabel}</span>
      </button>
    </div>
  );
}
