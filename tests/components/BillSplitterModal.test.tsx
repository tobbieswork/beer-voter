import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import i18n from '../../src/i18n';
import { BillSplitterModal } from '../../src/components/BillSplitterModal';

describe('BillSplitterModal Component', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('vi');
  });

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
  it('chưa có người tham gia: hiện trạng thái rỗng (M4)', () => {
    render(
      <BillSplitterModal
        isOpen={true}
        onClose={vi.fn()}
        eventTitle="Kèo"
        eventCode="P1"
        participants={[]}
      />
    );
    expect(screen.getByRole('heading', { name: /chưa có người tham gia/i })).toBeInTheDocument();
  });

  it('bỏ tick một người thì chia lại cho những người còn lại', () => {
    render(
      <BillSplitterModal
        isOpen={true}
        onClose={vi.fn()}
        eventTitle="Kèo"
        eventCode="P1"
        participants={mockParticipants}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /1\.000\.000đ/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Bia Thủ Tí/ }));
    expect(screen.getByText(/1 người uống/)).toBeInTheDocument();
  });
});
