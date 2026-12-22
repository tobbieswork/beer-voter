import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import i18n from '../../src/i18n';
import PinGate from '../../src/components/PinGate';

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const fillPin = (pin: string) => {
  for (let i = 0; i < pin.length; i++) {
    fireEvent.change(screen.getByRole('textbox', { name: `Số thứ ${i + 1} trong mã PIN 6 số` }), {
      target: { value: pin[i] },
    });
  }
};

describe('PinGate (bước nhập PIN ngay trên trang kèo)', () => {
  it('hiện ngay trong trang, không phải hộp thoại', () => {
    render(<PinGate eventId="e1" eventTitle="Kèo A" onSuccess={vi.fn()} onBack={vi.fn()} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', { name: /nhập mã pin/i })).toBeInTheDocument();
    expect(screen.getByText('Kèo A')).toBeInTheDocument();
  });

  it('PIN sai: báo lỗi tại ô nhập và xoá các ô', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ json: () => Promise.resolve({ valid: false }) })
    );
    const onSuccess = vi.fn();
    render(<PinGate eventId="e1" onSuccess={onSuccess} onBack={vi.fn()} />);
    fillPin('111111');
    expect(await screen.findByText(/mã pin không đúng/i)).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Số thứ 1 trong mã PIN 6 số' })).toHaveValue('');
  });

  it('PIN đúng: gửi token lên App', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ json: () => Promise.resolve({ valid: true, pinToken: 'tok' }) });
    vi.stubGlobal('fetch', fetchMock);
    const onSuccess = vi.fn();
    render(<PinGate eventId="e1" onSuccess={onSuccess} onBack={vi.fn()} />);
    fillPin('246810');
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith('tok'));
    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/e1/verify-pin');
  });

  it('lỗi mạng: báo lỗi kết nối tại ô nhập', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('x')));
    render(<PinGate eventId="e1" onSuccess={vi.fn()} onBack={vi.fn()} />);
    fillPin('246810');
    expect(await screen.findByText(/lỗi kết nối/i)).toBeInTheDocument();
  });

  it('nút Hủy quay về Lounge', () => {
    const onBack = vi.fn();
    render(<PinGate eventId="e1" onSuccess={vi.fn()} onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(onBack).toHaveBeenCalled();
  });
});
