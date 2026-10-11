import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { NavigationDock } from '../../src/components/NavigationDock';

describe('NavigationDock Component', () => {
  it('renders both Lounge and My Events tabs with Lounge active by default', () => {
    const handleTabChange = vi.fn();
    render(<NavigationDock activeTab="lounge" onTabChange={handleTabChange} />);

    const loungeBtn = screen.getByRole('button', { name: /lounge/i });
    const myEventsBtn = screen.getByRole('button', { name: /my parties|kèo của tôi/i });

    expect(loungeBtn).toBeInTheDocument();
    expect(myEventsBtn).toBeInTheDocument();
    expect(loungeBtn.className).toContain('active');
    expect(myEventsBtn.className).not.toContain('active');
    expect(loungeBtn).toHaveAttribute('aria-current', 'page');
    expect(myEventsBtn).not.toHaveAttribute('aria-current');
  });

  it('renders My Events as active when activeTab is my-events', () => {
    const handleTabChange = vi.fn();
    render(<NavigationDock activeTab="my-events" onTabChange={handleTabChange} />);

    const loungeBtn = screen.getByRole('button', { name: /lounge/i });
    const myEventsBtn = screen.getByRole('button', { name: /my parties|kèo của tôi/i });

    expect(myEventsBtn.className).toContain('active');
    expect(loungeBtn.className).not.toContain('active');
    expect(myEventsBtn).toHaveAttribute('aria-current', 'page');
  });

  it('triggers onTabChange when tabs are clicked', () => {
    const handleTabChange = vi.fn();
    render(<NavigationDock activeTab="lounge" onTabChange={handleTabChange} />);

    fireEvent.click(screen.getByRole('button', { name: /my parties|kèo của tôi/i }));
    expect(handleTabChange).toHaveBeenCalledWith('my-events');

    fireEvent.click(screen.getByRole('button', { name: /lounge/i }));
    expect(handleTabChange).toHaveBeenCalledWith('lounge');
  });

  it('renders optional create event button when prop is provided', () => {
    const handleCreate = vi.fn();
    render(
      <NavigationDock activeTab="lounge" onTabChange={vi.fn()} onCreateEventClick={handleCreate} />
    );

    const createBtn = screen.getByRole('button', { name: /new party|tạo kèo/i });
    expect(createBtn).toBeInTheDocument();
    fireEvent.click(createBtn);
    expect(handleCreate).toHaveBeenCalledTimes(1);
  });
});
