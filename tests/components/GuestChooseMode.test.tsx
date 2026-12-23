import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { GuestChooseMode } from '../../src/components/guest/GuestChooseMode';

vi.mock('@react-oauth/google', () => ({
  GoogleLogin: () => <button data-testid="google-login-btn">Google Login</button>,
}));

const props = {
  isVerifying: false,
  googleError: '',
  onGoogleSuccess: vi.fn(),
  onGoogleError: vi.fn(),
  onSelectGuestRegister: vi.fn(),
  onSelectGuestLogin: vi.fn(),
};

describe('GuestChooseMode - link GitHub', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    window.history.pushState({}, '', '/');
  });

  const githubHref = () => screen.getByRole('link', { name: /GitHub/i }).getAttribute('href');

  it('lấy id kèo từ đường dẫn /events/:id', () => {
    vi.stubEnv('VITE_GITHUB_CLIENT_ID', 'cid');
    window.history.pushState({}, '', '/events/ev_123');
    render(<GuestChooseMode {...props} />);
    expect(githubHref()).toBe('/api/auth/github/login?eventId=ev_123');
  });

  it('vẫn đọc ?eventId= của link cũ', () => {
    vi.stubEnv('VITE_GITHUB_CLIENT_ID', 'cid');
    window.history.pushState({}, '', '/?eventId=old_1');
    render(<GuestChooseMode {...props} />);
    expect(githubHref()).toBe('/api/auth/github/login?eventId=old_1');
  });

  it('không có kèo thì để trống eventId', () => {
    vi.stubEnv('VITE_GITHUB_CLIENT_ID', 'cid');
    render(<GuestChooseMode {...props} />);
    expect(githubHref()).toBe('/api/auth/github/login?eventId=');
  });
});
