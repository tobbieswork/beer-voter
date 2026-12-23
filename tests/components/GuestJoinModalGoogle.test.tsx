import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import GuestJoinModal from '../../src/components/GuestJoinModal';

// JWT giả có payload giải mã được: để chắc chắn không còn đường giải mã phía client (K-18)
const payload = btoa(JSON.stringify({ sub: '1', email: 'a@b.c', name: 'A' }));
const FAKE_CREDENTIAL = `h.${payload}.s`;

vi.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onSuccess }: { onSuccess: (r: { credential: string }) => void }) => (
    <button
      data-testid="google-login-btn"
      onClick={() => onSuccess({ credential: FAKE_CREDENTIAL })}
    >
      Google Login
    </button>
  ),
}));

describe('GuestJoinModal - Google xác thực (K-18)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const setup = () => {
    const onGoogleSuccess = vi.fn();
    render(
      <GuestJoinModal
        isOpen
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        onGoogleSuccess={onGoogleSuccess}
      />
    );
    return onGoogleSuccess;
  };

  it('server trả lỗi thì hiện lỗi inline và không đăng nhập', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    const onGoogleSuccess = setup();
    fireEvent.click(screen.getByTestId('google-login-btn'));
    expect(
      await screen.findByText(/Failed to verify Google login|Xác thực Google thất bại/i)
    ).toBeInTheDocument();
    expect(onGoogleSuccess).not.toHaveBeenCalled();
  });

  it('lỗi mạng cũng không đăng nhập', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    const onGoogleSuccess = setup();
    fireEvent.click(screen.getByTestId('google-login-btn'));
    await screen.findByText(/Failed to verify Google login|Xác thực Google thất bại/i);
    expect(onGoogleSuccess).not.toHaveBeenCalled();
  });

  it('server xác thực được thì đăng nhập với token của server', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          sub: '1',
          email: 'a@b.c',
          name: 'A',
          given_name: 'A',
          picture: '',
          token: 'srv-token',
        }),
      })
    );
    const onGoogleSuccess = setup();
    fireEvent.click(screen.getByTestId('google-login-btn'));
    await waitFor(() =>
      expect(onGoogleSuccess).toHaveBeenCalledWith(expect.objectContaining({ token: 'srv-token' }))
    );
  });
});
