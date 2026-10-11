import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { Card } from '../../../src/components/ui/Card';

describe('Card Primitive', () => {
  it('renders default elevation with border and padding', () => {
    render(<Card>Nội Dung Card</Card>);
    const card = screen.getByText('Nội Dung Card');
    expect(card).toBeInTheDocument();
    expect(card.className).toContain('rounded-[24px]');
    expect(card.className).toContain('border-glass');
    expect(card.className).toContain('bg-bg-card');
  });

  it('applies interactive hover styles when isInteractive is true', () => {
    render(<Card isInteractive>Interactive Card</Card>);
    const card = screen.getByText('Interactive Card');
    expect(card.className).toContain('cursor-pointer');
    expect(card.className).toContain('transition-all');
  });

  it('renders locked theme border when isLocked is true', () => {
    render(<Card isLocked>Locked Event</Card>);
    const card = screen.getByText('Locked Event');
    expect(card.className).toContain('border-[rgba(46,108,56,0.4)]');
  });
});
