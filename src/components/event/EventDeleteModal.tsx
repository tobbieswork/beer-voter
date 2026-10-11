import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import { Modal, Button } from '../ui';

interface EventDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventTitle: string;
  isDeleting: boolean;
  onConfirmDelete: () => void;
}

export function EventDeleteModal({
  isOpen,
  onClose,
  eventTitle,
  isDeleting,
  onConfirmDelete,
}: EventDeleteModalProps) {
  const { t, i18n } = useTranslation();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={i18n.language === 'en' ? 'Confirm Delete Party' : 'Xác Nhận Xóa Kèo'}
      maxWidth="max-w-[420px]"
    >
      <p className="modal-desc">
        {i18n.language === 'en'
          ? `Are you sure you want to delete "${eventTitle}"? All votes, proposals, and chats will be permanently deleted!`
          : `Bạn có chắc muốn xóa kèo "${eventTitle}" không? Toàn bộ vote, đề xuất và chat chit sẽ bị xóa vĩnh viễn!`}
      </p>

      <div className="form-actions-modal">
        <Button variant="secondary" onClick={onClose} disabled={isDeleting}>
          {t('create_event.cancel')}
        </Button>
        <Button
          variant="danger"
          onClick={onConfirmDelete}
          disabled={isDeleting}
          icon={<Trash2 className="w-4 h-4" />}
        >
          {isDeleting
            ? i18n.language === 'en'
              ? 'Deleting...'
              : 'Đang xóa...'
            : i18n.language === 'en'
              ? 'Delete Permanently'
              : 'Xóa Luôn!'}
        </Button>
      </div>
    </Modal>
  );
}
