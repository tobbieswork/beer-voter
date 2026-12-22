import React from 'react';
import { AlertTriangle, Info, WifiOff } from 'lucide-react';

export interface BannerProps {
  tone?: 'info' | 'warning' | 'error';
  message: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

const tones = {
  info: { cls: 'border-glass-active bg-bg-secondary', icon: <Info className="text-gold-text" /> },
  warning: {
    cls: 'border-glass-active bg-primary-container',
    icon: <WifiOff className="text-gold-text" />,
  },
  error: { cls: 'border-red bg-bg-secondary', icon: <AlertTriangle className="text-red" /> },
};

// Thanh thông báo trong trang (mất kết nối, lỗi tải, thông tin). Không chặn thao tác.
export const Banner: React.FC<BannerProps> = ({
  tone = 'info',
  message,
  actionLabel,
  onAction,
  className = '',
}) => {
  const t = tones[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium text-text-primary ${t.cls} ${className}`}
    >
      <span aria-hidden="true" className="inline-flex shrink-0 [&>svg]:h-5 [&>svg]:w-5">
        {t.icon}
      </span>
      <span className="flex-1">{message}</span>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="min-h-11 shrink-0 rounded-full px-3 font-bold text-gold-text underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-text"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
