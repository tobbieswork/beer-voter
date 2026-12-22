import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import i18n from '../../../src/i18n';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { TextField } from '../../../src/components/ui/TextField';

describe('TextField', () => {
  let prev = 'en';
  beforeAll(async () => {
    prev = i18n.language;
    await i18n.changeLanguage('vi');
  });
  afterAll(async () => {
    await i18n.changeLanguage(prev);
  });

  it('gắn nhãn với ô nhập để trình đọc màn hình và getByLabelText tìm được', () => {
    render(<TextField label="Tên kèo" />);
    expect(screen.getByLabelText('Tên kèo')).toBeInTheDocument();
  });

  it('hiện gợi ý và liên kết bằng aria-describedby', () => {
    render(<TextField label="Tên kèo" hint="Tối đa 100 ký tự" />);
    const input = screen.getByLabelText('Tên kèo');
    const hint = screen.getByText('Tối đa 100 ký tự');
    expect(input.getAttribute('aria-describedby')).toContain(hint.id);
  });

  it('lỗi: aria-invalid, thông báo lỗi được liên kết, thay cho gợi ý', () => {
    render(<TextField label="Tên kèo" hint="Gợi ý" error="Vui lòng nhập tên kèo" />);
    const input = screen.getByLabelText('Tên kèo');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const err = screen.getByText('Vui lòng nhập tên kèo');
    expect(input.getAttribute('aria-describedby')).toContain(err.id);
    expect(screen.queryByText('Gợi ý')).not.toBeInTheDocument();
  });

  it('đánh dấu bắt buộc hoặc tuỳ chọn bằng chữ, không chỉ bằng dấu *', () => {
    const { rerender } = render(<TextField label="Tên kèo" required />);
    expect(screen.getByLabelText(/Tên kèo/)).toBeRequired();
    expect(screen.getByText('Bắt buộc')).toBeInTheDocument();
    rerender(<TextField label="Tên thật" optional />);
    expect(screen.getByLabelText(/Tên thật/)).not.toBeRequired();
    expect(screen.getByText('Tùy chọn')).toBeInTheDocument();
  });

  it('chuyển tiếp onChange và value; hỗ trợ multiline', () => {
    const onChange = vi.fn();
    render(<TextField label="Ghi chú" multiline value="" onChange={onChange} />);
    const box = screen.getByLabelText('Ghi chú');
    expect(box.tagName).toBe('TEXTAREA');
    fireEvent.change(box, { target: { value: 'abc' } });
    expect(onChange).toHaveBeenCalled();
  });

  it('cỡ chữ ô nhập ≥ 16px để iOS không tự phóng to', () => {
    render(<TextField label="Tên kèo" />);
    expect(screen.getByLabelText('Tên kèo').className).toContain('text-base');
  });
});
