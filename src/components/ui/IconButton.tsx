import React from 'react';

export interface IconButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-label'
> {
  // Tên đọc bởi trình đọc màn hình và hiện làm tooltip; bắt buộc vì nút chỉ có icon
  label: string;
  icon: React.ReactNode;
  variant?: 'ghost' | 'soft' | 'primary';
  ref?: React.Ref<HTMLButtonElement>;
}

const variants = {
  ghost: 'bg-transparent text-text-secondary hover:bg-glass-hover hover:text-text-primary',
  soft: 'bg-bg-card border border-glass text-text-primary hover:border-glass-active',
  primary: 'bg-gold text-white hover:bg-gold-hover',
};

// Nút chỉ có icon, vùng bấm 44×44px
export const IconButton: React.FC<IconButtonProps> = ({
  label,
  icon,
  variant = 'ghost',
  className = '',
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    aria-label={label}
    title={label}
    className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-text ${variants[variant]} ${className}`}
    {...props}
  >
    <span aria-hidden="true" className="inline-flex [&>svg]:h-5 [&>svg]:w-5">
      {icon}
    </span>
  </button>
);
