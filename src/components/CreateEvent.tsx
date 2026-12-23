import { useState, useEffect, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Beer, Lightbulb } from 'lucide-react';
import { User } from '../types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Button, Chip, ConfirmDialog, Banner, TextField } from './ui';
import { getDynamicDatePresets } from './create-event/presets';
import { FormSection, StepBadge } from './create-event/FormSection';
import { PinInput } from './create-event/PinInput';
import { OptionsSection } from './create-event/OptionsSection';

interface CreateEventProps {
  currentUser: User | null;
  onCancel: () => void;
  onCreateSuccess: (newEventId: string) => void;
}

// Bản nháp giữ trong sessionStorage để tải lại trang không mất; không lưu mã PIN
export const CREATE_DRAFT_KEY = 'beervote_create_draft';

interface CreateDraft {
  title: string;
  dateOpts: string[];
  locOpts: string[];
  beerOpts: string[];
}

const isStringList = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string');

function loadDraft(): CreateDraft {
  const empty: CreateDraft = { title: '', dateOpts: [''], locOpts: [''], beerOpts: [''] };
  try {
    const raw = sessionStorage.getItem(CREATE_DRAFT_KEY);
    if (!raw) return empty;
    const d = JSON.parse(raw) as Partial<CreateDraft>;
    return {
      title: typeof d.title === 'string' ? d.title : '',
      dateOpts: isStringList(d.dateOpts) ? d.dateOpts : [''],
      locOpts: isStringList(d.locOpts) ? d.locOpts : [''],
      beerOpts: isStringList(d.beerOpts) ? d.beerOpts : [''],
    };
  } catch {
    return empty;
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(CREATE_DRAFT_KEY);
  } catch {
    // sessionStorage bị chặn: bỏ qua, chỉ mất tính năng nháp
  }
}

export default function CreateEvent({ currentUser, onCancel, onCreateSuccess }: CreateEventProps) {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();
  const [draft] = useState(loadDraft);
  const [title, setTitle] = useState(draft.title);
  const [dateOpts, setDateOpts] = useState<string[]>(draft.dateOpts);
  const [locOpts, setLocOpts] = useState<string[]>(draft.locOpts);
  const [beerOpts, setBeerOpts] = useState<string[]>(draft.beerOpts);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isDirty = [title, ...dateOpts, ...locOpts, ...beerOpts].some((v) => v.trim() !== '');

  // Ghi nháp mỗi khi form đổi; form trống thì xoá nháp
  useEffect(() => {
    try {
      if (isDirty) {
        sessionStorage.setItem(
          CREATE_DRAFT_KEY,
          JSON.stringify({ title, dateOpts, locOpts, beerOpts })
        );
      } else {
        sessionStorage.removeItem(CREATE_DRAFT_KEY);
      }
    } catch {
      // sessionStorage bị chặn: bỏ qua
    }
  }, [isDirty, title, dateOpts, locOpts, beerOpts]);

  const handleCancel = () => {
    if (isDirty) setConfirmDiscard(true);
    else onCancel();
  };
  const [pinDigits, setPinDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const titlePresets = t('create_event.presets.title', { returnObjects: true }) as string[];
  const locationPresets = t('create_event.presets.location', { returnObjects: true }) as string[];
  const beerPresets = t('create_event.presets.beer', { returnObjects: true }) as string[];
  const datePresets = getDynamicDatePresets({
    today: t('create_event.presets.date_today'),
    tomorrow: t('create_event.presets.date_tomorrow'),
    friday: t('create_event.presets.date_friday'),
    saturday: t('create_event.presets.date_saturday'),
  });

  const handleSelectPreset = (value: string, type: 'date' | 'location' | 'beer') => {
    let opts: string[], setOpts: (o: string[]) => void;
    if (type === 'date') {
      opts = dateOpts;
      setOpts = setDateOpts;
    } else if (type === 'location') {
      opts = locOpts;
      setOpts = setLocOpts;
    } else {
      opts = beerOpts;
      setOpts = setBeerOpts;
    }

    const emptyIndex = opts.findIndex((o) => o.trim() === '');
    if (emptyIndex > -1) {
      const updateOpts = [...opts];
      updateOpts[emptyIndex] = value;
      setOpts(updateOpts);
    } else {
      setOpts([...opts, value]);
    }
  };

  const handleOptChange = (index: number, value: string, type: 'date' | 'location' | 'beer') => {
    if (type === 'date') {
      const updateOpts = [...dateOpts];
      updateOpts[index] = value;
      setDateOpts(updateOpts);
    } else if (type === 'location') {
      const updateOpts = [...locOpts];
      updateOpts[index] = value;
      setLocOpts(updateOpts);
    } else {
      const updateOpts = [...beerOpts];
      updateOpts[index] = value;
      setBeerOpts(updateOpts);
    }
  };

  const addOptField = (type: 'date' | 'location' | 'beer') => {
    if (type === 'date') setDateOpts([...dateOpts, '']);
    else if (type === 'location') setLocOpts([...locOpts, '']);
    else setBeerOpts([...beerOpts, '']);
  };

  const removeOptField = (index: number, type: 'date' | 'location' | 'beer') => {
    if (type === 'date') {
      if (dateOpts.length === 1) return;
      setDateOpts(dateOpts.filter((_, i) => i !== index));
    } else if (type === 'location') {
      if (locOpts.length === 1) return;
      setLocOpts(locOpts.filter((_, i) => i !== index));
    } else {
      if (beerOpts.length === 1) return;
      setBeerOpts(beerOpts.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError(t('create_event.err_title'));
      return;
    }

    const partyPinVal = pinDigits.join('');
    if (partyPinVal && !/^\d{6}$/.test(partyPinVal)) {
      setError(t('create_event.err_pin'));
      return;
    }

    const filteredDates = dateOpts.filter((o) => o.trim() !== '');
    const filteredLocs = locOpts.filter((o) => o.trim() !== '');
    const filteredBeers = beerOpts.filter((o) => o.trim() !== '');

    if (filteredDates.length === 0 || filteredLocs.length === 0 || filteredBeers.length === 0) {
      setError(t('create_event.err_options'));
      return;
    }

    if (!currentUser) {
      setError(t('create_event.err_no_user'));
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(currentUser.token ? { Authorization: `Bearer ${currentUser.token}` } : {}),
        },
        body: JSON.stringify({
          title: title.trim(),
          dateOptions: filteredDates,
          locationOptions: filteredLocs,
          beerOptions: filteredBeers,
          ...(partyPinVal.length === 6 ? { partyPin: partyPinVal } : {}),
        }),
      });

      if (!response.ok) {
        throw new Error('Lỗi khi gửi dữ liệu tạo kèo!');
      }

      const newEvent = await response.json();
      clearDraft();
      onCreateSuccess(newEvent.id);
    } catch (err) {
      console.error(err);
      setError(t('create_event.err_network'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-[620px] pb-16">
      <h2 className="mb-3 text-2xl font-extrabold tracking-tight text-text-primary">
        {t('create_event.title')}
      </h2>
      <div className="mb-2 flex items-center gap-2.5">
        <div
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary shadow-sm"
        >
          <Beer className="h-5 w-5" />
        </div>
      </div>

      <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-glass bg-bg-secondary p-3">
        <Lightbulb aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p className="text-xs leading-relaxed text-text-secondary">{t('create_event.intro')}</p>
      </div>

      {error && <Banner tone="error" message={error} className="mb-4" />}

      <form onSubmit={handleSubmit}>
        {/* Bước 1: tên kèo */}
        <FormSection>
          <TextField
            id="event-title"
            label={
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-text-primary">
                <StepBadge n={1} />
                {t('create_event.name_label')}
              </span>
            }
            placeholder={t('create_event.name_placeholder')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={60}
            required
          />
          <div
            role="group"
            aria-label={t('create_event.name_label')}
            className="flex flex-wrap gap-2 pt-1"
          >
            {titlePresets.map((preset) => (
              <Chip key={preset} onClick={() => setTitle(preset)}>
                {preset}
              </Chip>
            ))}
          </div>
        </FormSection>

        {/* Bước 2: ngày/giờ */}
        <OptionsSection
          stepNumber={2}
          label={t('create_event.target_time_label')}
          type="datetime-local"
          placeholder=""
          options={dateOpts}
          presets={datePresets}
          addLabel={t('create_event.add_date')}
          onChangeOption={(idx, val) => handleOptChange(idx, val, 'date')}
          onRemoveOption={(idx) => removeOptField(idx, 'date')}
          onAddOption={() => addOptField('date')}
          onSelectPreset={(val) => handleSelectPreset(val, 'date')}
        />

        {/* Bước 3: địa điểm */}
        <OptionsSection
          stepNumber={3}
          label={t('event_detail.option_types.location')}
          type="text"
          placeholder={t('create_event.location_placeholder')}
          options={locOpts}
          presets={locationPresets}
          addLabel={t('create_event.add_location')}
          onChangeOption={(idx, val) => handleOptChange(idx, val, 'location')}
          onRemoveOption={(idx) => removeOptField(idx, 'location')}
          onAddOption={() => addOptField('location')}
          onSelectPreset={(val) => handleSelectPreset(val, 'location')}
        />

        {/* Bước 4: loại bia */}
        <OptionsSection
          stepNumber={4}
          label={t('event_detail.option_types.beer')}
          type="text"
          placeholder={t('create_event.beer_placeholder')}
          options={beerOpts}
          presets={beerPresets}
          addLabel={t('create_event.add_beer')}
          onChangeOption={(idx, val) => handleOptChange(idx, val, 'beer')}
          onRemoveOption={(idx) => removeOptField(idx, 'beer')}
          onAddOption={() => addOptField('beer')}
          onSelectPreset={(val) => handleSelectPreset(val, 'beer')}
        />

        {/* Bước 5: mã PIN */}
        <PinInput pinDigits={pinDigits} onChangeDigits={setPinDigits} />

        {!isOnline && (
          <Banner tone="warning" message={t('create_event.offline_hint')} className="mb-3" />
        )}

        <div className="flex gap-2.5 pt-2">
          <Button
            variant="secondary"
            className="min-h-[44px] flex-1 justify-center"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            {t('create_event.cancel')}
          </Button>
          <Button
            variant="primary"
            type="submit"
            className="min-h-[44px] flex-1 justify-center"
            isLoading={isSubmitting}
            disabled={isSubmitting || !isOnline}
          >
            {isSubmitting ? t('create_event.creating') : t('create_event.submit')}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        isOpen={confirmDiscard}
        title={t('create_event.discard_title')}
        message={t('create_event.discard_message')}
        confirmLabel={t('create_event.discard_confirm')}
        cancelLabel={t('create_event.discard_keep')}
        destructive
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          clearDraft();
          setConfirmDiscard(false);
          onCancel();
        }}
      />
    </section>
  );
}
