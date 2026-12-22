import React from 'react';

export interface SkeletonProps {
  // Nhãn đọc cho trình đọc màn hình, ví dụ "Đang tải danh sách kèo"
  label: string;
  lines?: number;
  // Hiện khung card bao quanh các dòng
  card?: boolean;
  className?: string;
}

// Khung chờ khi đang tải. Hiệu ứng nhấp nháy tắt khi người dùng chọn giảm chuyển động.
export const Skeleton: React.FC<SkeletonProps> = ({
  label,
  lines = 3,
  card = true,
  className = '',
}) => (
  <div
    role="status"
    aria-busy="true"
    aria-label={label}
    className={`${card ? 'rounded-[24px] border border-glass bg-bg-card p-5' : ''} ${className}`}
  >
    <div aria-hidden="true" className="flex flex-col gap-3 motion-safe:animate-pulse">
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className={`h-4 rounded-full bg-bg-card-hover ${i === 0 ? 'w-2/3 h-5' : i === lines - 1 ? 'w-1/2' : 'w-full'}`}
        />
      ))}
    </div>
  </div>
);
