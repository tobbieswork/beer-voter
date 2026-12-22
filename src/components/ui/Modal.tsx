import React, { useId, useRef } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useDialogBehavior } from './useDialogBehavior';

export interface ModalProps {
  isOpen: boolean;
  onClose?: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | string;
  ariaLabel?: string;
  className?: string;
  // 'center': hộp giữa màn hình; 'sheet': trượt từ dưới lên trên điện thoại, giữa màn hình từ 768px
  placement?: 'center' | 'sheet';
  role?: 'dialog' | 'alertdialog';
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  describedById?: string;
}

const maxWidthClasses: Record<string, string> = {
  sm: 'max-w-[380px]',
  md: 'max-w-[500px]',
  lg: 'max-w-[640px]',
  xl: 'max-w-[768px]',
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = 'md',
  ariaLabel,
  className = '',
  placement = 'center',
  role = 'dialog',
  initialFocusRef,
  describedById,
}) => {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = `dlg-${useId()}-title`;
  const descId = `dlg-${useId()}-desc`;
  useDialogBehavior(panelRef, { isOpen, onClose, initialFocusRef });

  if (!isOpen) return null;

  const widthClass = maxWidthClasses[maxWidth] || maxWidth;
  const isSheet = placement === 'sheet';
  const labelledBy = !ariaLabel && title ? titleId : undefined;

  // Portal ra body: cha có backdrop-filter/transform (như header) sẽ làm 'fixed' bị lệch và cắt mất hộp thoại
  return createPortal(
    <div
      className={`fixed inset-0 z-[1000] flex justify-center bg-[rgba(35,25,20,0.5)] backdrop-blur-md animate-fade-in ${
        isSheet ? 'items-end md:items-center md:p-6' : 'items-center p-4 sm:p-6'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        tabIndex={-1}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={describedById ?? (description ? descId : undefined)}
        className={`relative w-full ${widthClass} border border-glass-active bg-bg-card p-6 sm:p-8 shadow-[0_8px_32px_0_rgba(119,87,78,0.18)] overflow-y-auto outline-none ${
          isSheet
            ? 'max-h-[92dvh] rounded-t-[24px] pb-[max(1.5rem,env(safe-area-inset-bottom))] md:rounded-[24px] md:max-h-[90vh]'
            : 'max-h-[90vh] rounded-[24px]'
        } ${className}`}
      >
        {isSheet && (
          <div
            aria-hidden="true"
            className="mx-auto -mt-2 mb-3 h-1.5 w-10 rounded-full bg-glass md:hidden"
          />
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t('ui.close')}
            className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-text-muted hover:text-text-primary hover:bg-glass-hover transition-colors"
          >
            <X aria-hidden="true" className="w-5 h-5" />
          </button>
        )}

        {title && (
          <h3
            id={titleId}
            className="mb-1 px-8 text-center text-xl sm:text-2xl font-extrabold text-text-primary"
          >
            {title}
          </h3>
        )}
        {description && (
          <p id={descId} className="mb-6 text-center text-text-secondary text-sm">
            {description}
          </p>
        )}

        <div className="modal-content-body">{children}</div>
      </div>
    </div>,
    document.body
  );
};
