import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | 'primary'
    | 'secondary'
    | 'voting'
    | 'locked'
    | 'admin'
    | 'guest'
    | 'google'
    | 'neutral';
  pulse?: boolean;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  pulse = false,
  icon,
  children,
  className = '',
  ...props
}) => {
  const baseClasses =
    'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide select-none';

  const variantClasses = {
    primary: 'border border-[rgba(184,98,0,0.3)] bg-[rgba(184,98,0,0.12)] text-gold-text',
    secondary: 'border border-glass bg-[rgba(119,87,78,0.08)] text-text-secondary',
    voting:
      'border border-[rgba(178,95,0,0.3)] bg-[rgba(255,220,196,0.7)] text-amber animate-pulse-amber',
    locked: 'border border-[rgba(46,108,56,0.3)] bg-[rgba(46,108,56,0.12)] text-green',
    admin: 'border border-[rgba(184,98,0,0.3)] bg-[rgba(184,98,0,0.12)] text-gold-text',
    guest: 'border border-glass bg-[rgba(119,87,78,0.08)] text-text-secondary',
    google: 'border border-[rgba(66,133,244,0.3)] bg-[rgba(66,133,244,0.12)] text-[#1a73e8]',
    neutral: 'border border-glass bg-bg-secondary text-text-secondary',
  };

  return (
    <span className={`${baseClasses} ${variantClasses[variant]} ${className}`} {...props}>
      {pulse && <span className="w-2 h-2 rounded-full bg-current animate-ping mr-0.5" />}
      {icon}
      {children}
    </span>
  );
};
