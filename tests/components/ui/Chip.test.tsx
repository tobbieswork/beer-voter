import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { Chip } from '../../../src/components/ui/Chip';

describe('Chip Primitive', () => {
  it('renders default chip with text', () => {
    render(<Chip>Bia Hơi</Chip>);
    const chip = screen.getByRole('button', { name: /Bia Hơi/i });
    expect(chip).toBeInTheDocument();
    expect(chip.className).toContain('rounded-full');
  });

  it('renders selected state with gold accent background', () => {
    render(<Chip selected>Đã Chọn</Chip>);
    const chip = screen.getByRole('button', { name: /Đã Chọn/i });
    expect(chip.className).toContain('bg-gold');
    expect(chip.className).toContain('text-white');
  });

  it('handles click events', () => {
    const handleClick = vi.fn();
    render(<Chip onClick={handleClick}>Lựa Chọn</Chip>);
    fireEvent.click(screen.getByRole('button', { name: /Lựa Chọn/i }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
