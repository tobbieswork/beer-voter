import { useState, useEffect, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Beer, Lightbulb, AlertTriangle, Rocket } from 'lucide-react';
import { User } from '../types';
import { Button, ConfirmDialog } from './ui';
import {
  VI_TITLE_PRESETS,
  EN_TITLE_PRESETS,
  VI_LOCATION_PRESETS,
  EN_LOCATION_PRESETS,
  VI_BEER_PRESETS,
  EN_BEER_PRESETS,
  getDynamicDatePresets,
} from './create-event/presets';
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
  const { t, i18n } = useTranslation();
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

  const titlePresets = i18n.language === 'en' ? EN_TITLE_PRESETS : VI_TITLE_PRESETS;
  const locationPresets = i18n.language === 'en' ? EN_LOCATION_PRESETS : VI_LOCATION_PRESETS;
  const beerPresets = i18n.language === 'en' ? EN_BEER_PRESETS : VI_BEER_PRESETS;
  const datePresets = getDynamicDatePresets(i18n.language);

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
      setError(
        i18n.language === 'en'
          ? 'Please enter a gathering name!'
          : 'Vui lòng nhập tên kèo nhậu nhé!'
      );
      return;
    }

    const partyPinVal = pinDigits.join('');
    if (partyPinVal && !/^\d{6}$/.test(partyPinVal)) {
      setError(
        i18n.language === 'en'
          ? 'Party PIN must be exactly 6 digits (or left blank)!'
          : 'Mật khẩu bảo vệ phải đúng 6 chữ số (hoặc để trống)!'
      );
      return;
    }

    const filteredDates = dateOpts.filter((o) => o.trim() !== '');
    const filteredLocs = locOpts.filter((o) => o.trim() !== '');
    const filteredBeers = beerOpts.filter((o) => o.trim() !== '');

    if (filteredDates.length === 0 || filteredLocs.length === 0 || filteredBeers.length === 0) {
      setError(
        i18n.language === 'en'
          ? 'Please enter/select at least 1 option for each category (Date, Location, Beer)!'
          : 'Vui lòng nhập/chọn ít nhất 1 đề xuất ban đầu cho mỗi mục (Ngày/Giờ, Địa điểm, Loại bia)!'
      );
      return;
    }

    if (!currentUser) {
      setError(
        i18n.language === 'en'
          ? 'You need to set up a profile before creating an event!'
          : 'Bạn cần nhập thông tin trước khi tạo kèo!'
      );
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
      setError(
        i18n.language === 'en'
          ? 'Failed to create gathering. Check server connection!'
          : 'Không thể tạo kèo nhậu. Vui lòng kiểm tra kết nối tới Server!'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-[620px] pb-16">
      <h2 className="mb-3 text-2xl font-extrabold tracking-tight text-text-primary">
        {t('create_event.title')}
      </h2>
      <div className="flex items-center gap-2.5 mb-2">
        <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-primary shrink-0 shadow-sm">
          <Beer className="w-5 h-5" />
        </div>
      </div>

      <div className="bg-surface-container border border-border-glass rounded-2xl p-3 flex items-start gap-2.5 mb-4">
        <Lightbulb className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <p className="text-xs text-text-secondary leading-relaxed">
          {i18n.language === 'en'
            ? 'Set up initial suggestions. Friends can vote or propose new ideas! You will be designated as Host.'
            : 'Khởi tạo phòng vote dân chủ. Bạn bè sẽ cùng bỏ phiếu thời gian, địa điểm và gu bia để chốt kèo nhanh nhất! Bạn tạo kèo sẽ mặc định làm Chủ Kèo.'}
        </p>
      </div>

      {error && (
        <div className="modal-error-box mb-4 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* SECTION 1: Tên Kèo */}
        <div className="form-section-card bg-surface border border-border-glass rounded-2xl p-4 mb-4 shadow-[0_1px_4px_rgba(119,87,78,0.06)] space-y-2.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="event-title"
              className="text-xs font-bold uppercase tracking-wide text-text-primary flex items-center gap-1.5 font-display mb-0"
            >
              <span className="w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center">
                1
              </span>
              {t('create_event.name_label')}
            </label>
            <span className="text-[11px] text-primary font-semibold">
              {i18n.language === 'en' ? 'Required' : 'Bắt buộc'}
            </span>
          </div>
          <input
            type="text"
            id="event-title"
            placeholder={t('create_event.name_placeholder')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={60}
            required
          />
          <div className="presets-container pt-1">
            {titlePresets.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                className="quick-chat-tag"
                onClick={() => setTitle(preset)}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* SECTION 2: Đề xuất Ngày/Giờ */}
        <OptionsSection
          stepNumber={2}
          label={t('create_event.target_time_label')}
          type="datetime-local"
          placeholder=""
          options={dateOpts}
          presets={datePresets}
          addLabel={i18n.language === 'en' ? 'Add Another Date/Time Option' : 'Thêm Giờ Khác'}
          onChangeOption={(idx, val) => handleOptChange(idx, val, 'date')}
          onRemoveOption={(idx) => removeOptField(idx, 'date')}
          onAddOption={() => addOptField('date')}
          onSelectPreset={(val) => handleSelectPreset(val, 'date')}
        />

        {/* SECTION 3: Đề xuất Địa Điểm */}
        <OptionsSection
          stepNumber={3}
          label={t('event_detail.option_types.location')}
          type="text"
          placeholder={
            i18n.language === 'en'
              ? 'e.g. Riverside Draft Beer, Crab Hotpot...'
              : 'Ví dụ: Bia Hơi Bờ Sông, Lẩu Cua Đồng...'
          }
          options={locOpts}
          presets={locationPresets}
          addLabel={i18n.language === 'en' ? 'Add Another Location Option' : 'Thêm Quán Khác'}
          onChangeOption={(idx, val) => handleOptChange(idx, val, 'location')}
          onRemoveOption={(idx) => removeOptField(idx, 'location')}
          onAddOption={() => addOptField('location')}
          onSelectPreset={(val) => handleSelectPreset(val, 'location')}
        />

        {/* SECTION 4: Đề xuất Loại Bia */}
        <OptionsSection
          stepNumber={4}
          label={t('event_detail.option_types.beer')}
          type="text"
          placeholder={
            i18n.language === 'en'
              ? 'e.g. Hanoi Draft Beer, IPA Craft...'
              : 'Ví dụ: Bia hơi Hà Nội mát lạnh, Bia thủ công...'
          }
          options={beerOpts}
          presets={beerPresets}
          addLabel={i18n.language === 'en' ? 'Add Another Beer Option' : 'Thêm Loại Bia Khác'}
          onChangeOption={(idx, val) => handleOptChange(idx, val, 'beer')}
          onRemoveOption={(idx) => removeOptField(idx, 'beer')}
          onAddOption={() => addOptField('beer')}
          onSelectPreset={(val) => handleSelectPreset(val, 'beer')}
        />

        {/* SECTION 5: Mật Khẩu Bảo Vệ */}
        <PinInput pinDigits={pinDigits} onChangeDigits={setPinDigits} />

        <div className="flex gap-2.5 pt-2">
          <Button
            variant="secondary"
            className="flex-1 justify-center min-h-[44px]"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            {t('create_event.cancel')}
          </Button>
          <Button
            variant="primary"
            type="submit"
            className="flex-1 justify-center min-h-[44px]"
            disabled={isSubmitting}
            icon={<Rocket className="w-4 h-4 shrink-0" />}
          >
            {isSubmitting
              ? i18n.language === 'en'
                ? 'Creating...'
                : 'Đang tạo...'
              : t('create_event.submit')}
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
