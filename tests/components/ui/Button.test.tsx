import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { Button } from '../../../src/components/ui/Button';

describe('Button Primitive', () => {
  it('renders primary variant with proper text and classes', () => {
    render(<Button variant="primary">Bắt Đầu</Button>);
    const btn = screen.getByRole('button', { name: /Bắt Đầu/i });
    expect(btn).toBeInTheDocument();
    expect(btn.className).toContain('bg-gold');
    expect(btn.className).toContain('rounded-full');
  });

  it('renders secondary variant', () => {
    render(<Button variant="secondary">Quay Lại</Button>);
    const btn = screen.getByRole('button', { name: /Quay Lại/i });
    expect(btn.className).toContain('bg-bg-card');
    expect(btn.className).toContain('border-glass');
  });

  it('renders danger and outline-danger variants', () => {
    const { rerender } = render(<Button variant="danger">Xoá</Button>);
    expect(screen.getByRole('button', { name: /Xoá/i }).className).toContain('bg-red');

    rerender(<Button variant="outline-danger">Huỷ</Button>);
    expect(screen.getByRole('button', { name: /Huỷ/i }).className).toContain('text-red');
  });

  it('handles click events when not disabled or loading', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Bấm Vào</Button>);
    fireEvent.click(screen.getByRole('button', { name: /Bấm Vào/i }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('disables button and displays loading state', () => {
    const handleClick = vi.fn();
    render(
      <Button isLoading onClick={handleClick}>
        Đang Lưu
      </Button>
    );
    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(handleClick).not.toHaveBeenCalled();
  });
});
