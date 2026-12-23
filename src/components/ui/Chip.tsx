import React from 'react';

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  icon?: React.ReactNode;
  count?: number;
}

export const Chip: React.FC<ChipProps> = ({
  selected = false,
  icon,
  count,
  children,
  className = '',
  ...props
}) => {
  const baseClasses =
    'inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-text';

  const selectedClasses = selected
    ? 'bg-gold text-white shadow-sm font-bold'
    : 'bg-bg-card border border-glass text-text-secondary hover:border-glass-active hover:bg-bg-card-hover';

  return (
    <button type="button" className={`${baseClasses} ${selectedClasses} ${className}`} {...props}>
      {icon}
      <span>{children}</span>
      {count !== undefined && (
        <span
          className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
            selected ? 'bg-white/20 text-white' : 'bg-bg-secondary text-text-muted'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
};
