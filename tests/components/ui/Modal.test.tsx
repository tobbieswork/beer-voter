import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { Modal } from '../../../src/components/ui/Modal';

describe('Modal Primitive', () => {
  it('does not render when isOpen is false', () => {
    const { container } = render(
      <Modal isOpen={false} onClose={vi.fn()} title="Tiêu Đề">
        Nội dung modal
      </Modal>
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders with accessibility attributes when isOpen is true', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} title="Tiêu Đề Modal">
        Nội dung modal
      </Modal>
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Tiêu Đề Modal')).toBeInTheDocument();
    expect(screen.getByText('Nội dung modal')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Tiêu Đề">
        Nội dung
      </Modal>
    );
    const closeBtn = screen.getByRole('button', { name: /đóng|close/i });
    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when Escape key is pressed', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Tiêu Đề">
        Nội dung
      </Modal>
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
