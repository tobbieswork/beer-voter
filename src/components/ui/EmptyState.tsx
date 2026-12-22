import React from 'react';
import { Button } from './Button';

export interface EmptyStateProps {
  title: string;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

// Trạng thái rỗng: nói rõ chưa có gì và bước tiếp theo là gì
export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  headingLevel = 3,
  className = '',
}) => {
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4';
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-[24px] border border-dashed border-glass bg-bg-secondary px-6 py-10 text-center ${className}`}
    >
      {icon && (
        <div
          aria-hidden="true"
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-container text-primary [&>svg]:h-7 [&>svg]:w-7"
        >
          {icon}
        </div>
      )}
      <Heading className="text-lg font-bold text-text-primary">{title}</Heading>
      {description && <p className="max-w-sm text-sm text-text-secondary">{description}</p>}
      {actionLabel && onAction && (
        <Button className="mt-2" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
