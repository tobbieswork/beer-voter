import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { Badge } from '../../../src/components/ui/Badge';

describe('Badge Primitive', () => {
  it('renders voting status badge with pulsing dot', () => {
    render(<Badge variant="voting">Đang Vote</Badge>);
    const badge = screen.getByText('Đang Vote');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('text-amber');
  });

  it('renders locked status badge', () => {
    render(<Badge variant="locked">Đã Chốt Kèo</Badge>);
    const badge = screen.getByText('Đã Chốt Kèo');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('text-green');
  });

  it('renders admin role badge', () => {
    render(<Badge variant="admin">Chủ Kèo</Badge>);
    const badge = screen.getByText('Chủ Kèo');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('text-gold');
  });
});
