import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose?: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | string;
  ariaLabel?: string;
  className?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = 'md',
  ariaLabel,
  className = '',
}) => {
  useEffect(() => {
    if (!isOpen || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidthClasses: Record<string, string> = {
    sm: 'max-w-[380px]',
    md: 'max-w-[500px]',
    lg: 'max-w-[640px]',
    xl: 'max-w-[768px]',
  };
  const widthClass = maxWidthClasses[maxWidth] || maxWidth;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bg-[rgba(35,25,20,0.5)] backdrop-blur-md animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel || (typeof title === 'string' ? title : undefined)}
        className={`relative w-full ${widthClass} rounded-[24px] border border-glass-active p-6 sm:p-8 bg-bg-card shadow-[0_8px_32px_0_rgba(119,87,78,0.18),0_0_15px_rgba(184,98,0,0.12)] max-h-[90vh] overflow-y-auto ${className}`}
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="absolute right-4 top-4 p-1.5 rounded-full text-text-muted hover:text-text-primary hover:bg-glass-hover transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {title && (
          <h3 className="mb-1 text-center text-xl sm:text-2xl font-extrabold text-text-primary">
            {title}
          </h3>
        )}
        {description && (
          <p className="mb-6 text-center text-text-secondary text-sm">{description}</p>
        )}

        <div className="modal-content-body">{children}</div>
      </div>
    </div>
  );
};
