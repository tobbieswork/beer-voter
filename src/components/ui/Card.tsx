import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: 'flat' | 'low' | 'default' | 'high';
  variant?: 'flat' | 'low' | 'default' | 'high';
  isInteractive?: boolean;
  isLocked?: boolean;
}

export const Card: React.FC<CardProps> = ({
  elevation = 'default',
  variant,
  isInteractive = false,
  isLocked = false,
  children,
  className = '',
  ...props
}) => {
  const activeElevation = variant || elevation;
  const baseClasses =
    'relative w-full rounded-[24px] border transition-all duration-300 p-6 overflow-hidden';

  const elevationClasses = {
    flat: 'bg-bg-primary border-transparent',
    low: 'bg-bg-secondary border-glass shadow-sm',
    default: 'bg-bg-card border-glass shadow-glass',
    high: 'bg-bg-card-hover border-glass-active shadow-[0_8px_24px_rgba(119,87,78,0.16)]',
  };

  const interactiveClasses = isInteractive
    ? 'cursor-pointer hover:-translate-y-1 hover:border-glass-active hover:shadow-[0_8px_24px_rgba(119,87,78,0.16),0_0_12px_rgba(184,98,0,0.12)]'
    : '';

  const lockedClasses = isLocked
    ? 'border-[rgba(46,108,56,0.4)] shadow-[0_8px_32px_0_rgba(119,87,78,0.12),0_0_15px_rgba(46,108,56,0.1)]'
    : '';

  return (
    <div
      className={`${baseClasses} ${elevationClasses[activeElevation]} ${interactiveClasses} ${lockedClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
