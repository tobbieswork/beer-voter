import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import i18n from '../../src/i18n';
import { EventNotFound, EventLoadError } from '../../src/components/EventLoadState';

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

describe('EventNotFound', () => {
  it('hiện trang không tìm thấy kèo và nút về Lounge', () => {
    const onBack = vi.fn();
    render(<EventNotFound onBack={onBack} />);
    expect(screen.getByRole('heading', { name: 'Không tìm thấy kèo này' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Về Lounge' }));
    expect(onBack).toHaveBeenCalled();
  });
});

describe('EventLoadError', () => {
  it('báo lỗi tại chỗ và có nút Thử lại', () => {
    const onRetry = vi.fn();
    render(<EventLoadError onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Không tải được kèo');
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetry).toHaveBeenCalled();
  });
});
