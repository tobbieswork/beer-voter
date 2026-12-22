import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'outline-danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  icon?: React.ReactNode;
  // React 19: ref là prop thường
  ref?: React.Ref<HTMLButtonElement>;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  icon,
  children,
  className = '',
  disabled,
  ...props
}) => {
  const iconElement = leftIcon || icon;
  const baseClasses =
    'inline-flex items-center justify-center font-bold rounded-full transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-text';

  const sizeClasses = {
    sm: 'px-4 py-1.5 text-xs gap-1.5 min-h-[36px]',
    md: 'px-6 py-2.5 text-sm gap-2 min-h-[44px]',
    lg: 'px-8 py-3 text-base gap-2.5 min-h-[50px]',
  };

  const variantClasses = {
    primary: 'bg-gold hover:bg-gold-hover text-white shadow-gold hover:-translate-y-0.5',
    secondary:
      'bg-bg-card hover:bg-bg-card-hover text-text-primary border border-glass hover:border-glass-active shadow-sm',
    success: 'bg-green hover:opacity-90 text-white shadow-sm hover:-translate-y-0.5',
    danger: 'bg-red hover:opacity-90 text-white shadow-sm hover:-translate-y-0.5',
    'outline-danger':
      'border border-[rgba(186,26,26,0.25)] text-red bg-[rgba(186,26,26,0.08)] hover:bg-[rgba(186,26,26,0.16)]',
    ghost: 'text-text-primary hover:bg-glass-hover bg-transparent',
  };

  return (
    <button
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-1.5" />
      ) : (
        iconElement
      )}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
};
