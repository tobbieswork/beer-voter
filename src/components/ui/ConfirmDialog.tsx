import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from './Modal';
import { Button } from './Button';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  // Nói rõ hậu quả của hành động
  message?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

// Thay cho window.confirm(): tiêu đề, hậu quả, nút huỷ và nút xác nhận.
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  isLoading = false,
  onConfirm,
  onCancel,
  children,
}) => {
  const { t } = useTranslation();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const messageId = `confirm-${useId()}-msg`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isLoading ? undefined : onCancel}
      title={title}
      maxWidth="sm"
      role="alertdialog"
      describedById={message ? messageId : undefined}
      // Hành động phá huỷ: focus nút an toàn trước
      initialFocusRef={destructive ? cancelRef : confirmRef}
    >
      {message && (
        <p id={messageId} className="mb-6 text-center text-sm text-text-secondary">
          {message}
        </p>
      )}
      {children}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
        <Button
          ref={cancelRef}
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={isLoading}
          className="w-full sm:w-auto"
        >
          {cancelLabel ?? t('ui.cancel')}
        </Button>
        <Button
          ref={confirmRef}
          type="button"
          variant={destructive ? 'danger' : 'primary'}
          onClick={onConfirm}
          isLoading={isLoading}
          className="w-full sm:w-auto"
        >
          {confirmLabel ?? t('ui.confirm')}
        </Button>
      </div>
    </Modal>
  );
};
