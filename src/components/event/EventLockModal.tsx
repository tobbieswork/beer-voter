import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, MapPin, Beer, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Modal, Button, TextField } from '../ui';

interface EventLockModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDateTime: string;
  defaultLocation: string;
  defaultBeerStyle: string;
  onConfirmLock: (data: {
    finalDateTime: string;
    finalLocation: string;
    finalBeerStyle: string;
  }) => void;
}

const FieldLabel = ({ icon, text }: { icon: React.ReactNode; text: string }) => (
  <span className="flex items-center gap-1.5 uppercase">
    {icon}
    {text}
  </span>
);

export function EventLockModal({
  isOpen,
  onClose,
  defaultDateTime,
  defaultLocation,
  defaultBeerStyle,
  onConfirmLock,
}: EventLockModalProps) {
  const { t } = useTranslation();
  const [finalDateTime, setFinalDateTime] = useState(defaultDateTime);
  const [finalLocation, setFinalLocation] = useState(defaultLocation);
  const [finalBeerStyle, setFinalBeerStyle] = useState(defaultBeerStyle);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('event_detail.lock_title')}
      maxWidth="max-w-[500px]"
    >
      <p className="mb-5 text-center text-sm text-text-secondary">{t('event_detail.lock_desc')}</p>

      <div className="flex flex-col gap-4">
        <TextField
          type="datetime-local"
          id="final-date"
          label={
            <FieldLabel
              icon={<Calendar aria-hidden="true" className="h-4 w-4 text-primary" />}
              text={t('create_event.target_time_label')}
            />
          }
          value={finalDateTime}
          onChange={(e) => setFinalDateTime(e.target.value)}
          required
        />
        <TextField
          type="text"
          id="final-location"
          label={
            <FieldLabel
              icon={<MapPin aria-hidden="true" className="h-4 w-4 text-primary" />}
              text={t('event_detail.final_location')}
            />
          }
          value={finalLocation}
          onChange={(e) => setFinalLocation(e.target.value)}
          placeholder={t('event_detail.final_location_ph')}
          required
        />
        <TextField
          type="text"
          id="final-beer"
          label={
            <FieldLabel
              icon={<Beer aria-hidden="true" className="h-4 w-4 text-amber" />}
              text={t('event_detail.final_beer')}
            />
          }
          value={finalBeerStyle}
          onChange={(e) => setFinalBeerStyle(e.target.value)}
          placeholder={t('event_detail.final_beer_ph')}
          required
        />
      </div>

      <div className="my-4 flex items-start gap-2 rounded-xl border border-glass-active bg-primary-container/40 p-3 text-sm text-text-primary">
        <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-text" />
        <p>
          <strong>{t('event_detail.lock_note_label')}</strong> {t('event_detail.lock_note')}
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Button variant="secondary" className="flex-1 justify-center" onClick={onClose}>
          {t('create_event.cancel')}
        </Button>
        <Button
          variant="primary"
          className="flex-1 justify-center"
          onClick={() => onConfirmLock({ finalDateTime, finalLocation, finalBeerStyle })}
          icon={<CheckCircle2 aria-hidden="true" className="h-4 w-4" />}
        >
          {t('event_detail.lock_confirm')}
        </Button>
      </div>
    </Modal>
  );
}
