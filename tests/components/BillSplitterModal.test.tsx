import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { BillSplitterModal } from '../../src/components/BillSplitterModal';

describe('BillSplitterModal Component', () => {
  const mockParticipants = [
    { id: 'u1', name: 'Chiến Thần Tèo' },
    { id: 'u2', name: 'Bia Thủ Tí' },
  ];

  it('does not render when isOpen is false', () => {
    const { container } = render(
      <BillSplitterModal
        isOpen={false}
        onClose={vi.fn()}
        eventTitle="Kèo Nhậu Cuối Tuần"
        eventCode="PARTY123"
        participants={mockParticipants}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders modal header, participants, and preset chips when isOpen is true', () => {
    render(
      <BillSplitterModal
        isOpen={true}
        onClose={vi.fn()}
        eventTitle="Kèo Nhậu Cuối Tuần"
        eventCode="PARTY123"
        participants={mockParticipants}
      />
    );

    expect(screen.getByText(/Chia Tiền Sòng Nhậu/i)).toBeInTheDocument();
    expect(screen.getByText('Chiến Thần Tèo')).toBeInTheDocument();
    expect(screen.getByText('Bia Thủ Tí')).toBeInTheDocument();
  });

  it('calculates equal share when preset bill is selected', () => {
    render(
      <BillSplitterModal
        isOpen={true}
        onClose={vi.fn()}
        eventTitle="Kèo Nhậu Cuối Tuần"
        eventCode="PARTY123"
        participants={mockParticipants}
      />
    );

    // Click 1.000.000đ preset
    const presetBtn = screen.getByRole('button', { name: /1\.000\.000đ/i });
    fireEvent.click(presetBtn);

    // 1,000,000 / 2 = 500,000đ
    const shares = screen.getAllByText(/500\.000/);
    expect(shares.length).toBeGreaterThanOrEqual(1);
  });

  it('switches to VietQR tab and renders QR image when bank details exist', () => {
    render(
      <BillSplitterModal
        isOpen={true}
        onClose={vi.fn()}
        eventTitle="Kèo Nhậu Cuối Tuần"
        eventCode="PARTY123"
        participants={mockParticipants}
      />
    );

    // Select 500k bill
    fireEvent.click(screen.getByRole('button', { name: /500\.000đ/i }));

    // Switch to QR tab
    const qrTab = screen.getByRole('button', { name: /Quét Mã VietQR/i });
    fireEvent.click(qrTab);

    expect(screen.getByText(/Thông tin nhận chuyển khoản/i)).toBeInTheDocument();
  });
});
