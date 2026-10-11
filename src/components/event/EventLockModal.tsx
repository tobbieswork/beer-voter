import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, MapPin, Beer, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Modal, Button } from '../ui';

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

export function EventLockModal({
  isOpen,
  onClose,
  defaultDateTime,
  defaultLocation,
  defaultBeerStyle,
  onConfirmLock,
}: EventLockModalProps) {
  const { t, i18n } = useTranslation();
  const [finalDateTime, setFinalDateTime] = useState(defaultDateTime);
  const [finalLocation, setFinalLocation] = useState(defaultLocation);
  const [finalBeerStyle, setFinalBeerStyle] = useState(defaultBeerStyle);

  const handleConfirm = () => {
    onConfirmLock({
      finalDateTime,
      finalLocation,
      finalBeerStyle,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={i18n.language === 'en' ? 'Confirm Finalize Gathering' : 'Xác Nhận Chốt Kèo Nhậu'}
      maxWidth="max-w-[500px]"
    >
      <p className="modal-desc">
        {i18n.language === 'en'
          ? 'The system has automatically prefilled options with highest votes. Adjust them if needed before finalizing!'
          : 'Hệ thống đã tự động lấy các phương án có lượt VOTE cao nhất hiện tại. Bạn có thể điều chỉnh lại thông tin trước khi chốt chính thức!'}
      </p>

      <div className="form-group">
        <label htmlFor="final-date" className="flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-primary" />
          <span>{t('create_event.target_time_label')}</span>
        </label>
        <input
          type="datetime-local"
          id="final-date"
          value={finalDateTime}
          onChange={(e) => setFinalDateTime(e.target.value)}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="final-location" className="flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-amber-600" />
          <span>{i18n.language === 'en' ? 'Final Location' : 'Chốt Địa Điểm Nhậu'}</span>
        </label>
        <input
          type="text"
          id="final-location"
          value={finalLocation}
          onChange={(e) => setFinalLocation(e.target.value)}
          placeholder={
            i18n.language === 'en' ? 'e.g. Riverside Draft Beer Bar' : 'Ví dụ: Lẩu Dê Đồng Quê'
          }
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="final-beer" className="flex items-center gap-1.5">
          <Beer className="w-4 h-4 text-amber-500" />
          <span>
            {i18n.language === 'en' ? 'Final Beer / Vibe Style' : 'Chốt Loại Bia / Vibe Quán'}
          </span>
        </label>
        <input
          type="text"
          id="final-beer"
          value={finalBeerStyle}
          onChange={(e) => setFinalBeerStyle(e.target.value)}
          placeholder={
            i18n.language === 'en'
              ? 'e.g. Rich IPA Craft Beer'
              : 'Ví dụ: Bia thủ công IPA thơm nồng'
          }
          required
        />
      </div>

      <div className="warning-box mb-4 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          {i18n.language === 'en' ? (
            <>
              <strong>Note:</strong> Once finalized, voting and proposals will be permanently locked
              for everyone. The countdown timer will start immediately!
            </>
          ) : (
            <>
              <strong>Lưu ý:</strong> Khi bạn bấm <strong>Xác Nhận Chốt</strong>, tính năng vote và
              đề xuất sẽ bị đóng băng vĩnh viễn đối với mọi thành viên. Đồng hồ đếm ngược sẽ kích
              hoạt ngay lập tức!
            </>
          )}
        </div>
      </div>

      <div className="form-actions-modal">
        <Button variant="secondary" onClick={onClose}>
          {t('create_event.cancel')}
        </Button>
        <Button
          variant="primary"
          onClick={handleConfirm}
          icon={<CheckCircle2 className="w-4 h-4" />}
        >
          {i18n.language === 'en' ? 'Confirm Finalize' : 'Xác Nhận Chốt Luôn!'}
        </Button>
      </div>
    </Modal>
  );
}
