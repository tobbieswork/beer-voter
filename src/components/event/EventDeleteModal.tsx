import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../ui';

interface EventDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventTitle: string;
  isDeleting: boolean;
  onConfirmDelete: () => void;
}

// Xác nhận xoá kèo: dùng ConfirmDialog chung (focus mặc định vào nút "Giữ lại")
export function EventDeleteModal({
  isOpen,
  onClose,
  eventTitle,
  isDeleting,
  onConfirmDelete,
}: EventDeleteModalProps) {
  const { t } = useTranslation();

  return (
    <ConfirmDialog
      isOpen={isOpen}
      title={t('event_detail.delete_title')}
      message={t('event_detail.delete_message', { title: eventTitle })}
      confirmLabel={isDeleting ? t('event_detail.deleting') : t('event_detail.delete_confirm')}
      cancelLabel={t('event_detail.delete_cancel')}
      destructive
      isLoading={isDeleting}
      onConfirm={onConfirmDelete}
      onCancel={onClose}
    />
  );
}
