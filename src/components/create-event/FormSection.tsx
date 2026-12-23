import React from 'react';

interface FormSectionProps {
  children: React.ReactNode;
}

// Khung một bước trong form tạo kèo
export function FormSection({ children }: FormSectionProps) {
  return (
    <div className="mb-4 space-y-2.5 rounded-2xl border border-glass bg-bg-card p-4 shadow-sm">
      {children}
    </div>
  );
}

// Huy hiệu số bước, chỉ để trang trí
export function StepBadge({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-[11px] font-bold text-white"
    >
      {n}
    </span>
  );
}
