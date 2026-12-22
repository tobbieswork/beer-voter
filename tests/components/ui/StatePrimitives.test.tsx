import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { Beer } from 'lucide-react';
import { IconButton } from '../../../src/components/ui/IconButton';
import { EmptyState } from '../../../src/components/ui/EmptyState';
import { Skeleton } from '../../../src/components/ui/Skeleton';
import { Banner } from '../../../src/components/ui/Banner';

describe('IconButton', () => {
  it('bắt buộc có tên truy cập, vùng bấm tối thiểu 44px', () => {
    const onClick = vi.fn();
    render(<IconButton label="Chia sẻ" icon={<Beer />} onClick={onClick} />);
    const btn = screen.getByRole('button', { name: 'Chia sẻ' });
    expect(btn.className).toContain('min-h-11');
    expect(btn.className).toContain('min-w-11');
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalled();
  });

  it('icon được ẩn khỏi trình đọc màn hình', () => {
    render(<IconButton label="Chia sẻ" icon={<Beer data-testid="ic" />} />);
    expect(screen.getByTestId('ic').closest('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe('EmptyState', () => {
  it('có tiêu đề, mô tả và hành động', () => {
    const onAction = vi.fn();
    render(
      <EmptyState
        title="Chưa có kèo nào"
        description="Tạo kèo đầu tiên cho hội bạn."
        actionLabel="Tạo kèo mới"
        onAction={onAction}
      />
    );
    expect(screen.getByRole('heading', { name: 'Chưa có kèo nào' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tạo kèo mới' }));
    expect(onAction).toHaveBeenCalled();
  });
});

describe('Skeleton', () => {
  it('báo đang tải cho trình đọc màn hình bằng một nhãn duy nhất', () => {
    render(<Skeleton label="Đang tải danh sách kèo" lines={3} />);
    const s = screen.getByRole('status', { name: 'Đang tải danh sách kèo' });
    expect(s).toHaveAttribute('aria-busy', 'true');
  });
});

describe('Banner', () => {
  it('cảnh báo mất kết nối đọc ngay (role status), có nút hành động tuỳ chọn', () => {
    const onAction = vi.fn();
    render(
      <Banner tone="warning" message="Mất kết nối" actionLabel="Thử lại" onAction={onAction} />
    );
    expect(screen.getByRole('status')).toHaveTextContent('Mất kết nối');
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onAction).toHaveBeenCalled();
  });

  it('lỗi dùng role alert', () => {
    render(<Banner tone="error" message="Không tải được kèo" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Không tải được kèo');
  });
});
