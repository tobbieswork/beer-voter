import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import GuestJoinModal from '../../src/components/GuestJoinModal';

vi.mock('@react-oauth/google', () => ({
  GoogleLogin: () => <button data-testid="google-login-btn">Google Login</button>,
}));

describe('GuestJoinModal Characterization Tests', () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    onSubmit: vi.fn(),
    onGoogleSuccess: vi.fn(),
    usedNicknames: ['Beer Thủ Vô Song 🍺'],
  };

  it('does not render when isOpen is false', () => {
    const { container } = render(<GuestJoinModal {...defaultProps} isOpen={false} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders mode choose with quick sign in and guest options', () => {
    render(<GuestJoinModal {...defaultProps} />);
    expect(screen.getByText(/Vào Sòng Nhậu BeerVote!|Welcome to BeerVote!/i)).toBeInTheDocument();
    expect(screen.getByTestId('google-login-btn')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Tạo Tài Khoản Khách Mới|Create New Guest Account/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Đăng Nhập Khách Cũ|Login Old Guest Account/i })
    ).toBeInTheDocument();
  });

  it('transitions to guest registration mode when Create Guest is clicked', () => {
    render(<GuestJoinModal {...defaultProps} />);
    const createBtn = screen.getByRole('button', {
      name: /Tạo Tài Khoản Khách Mới|Create New Guest Account/i,
    });
    fireEvent.click(createBtn);

    expect(screen.getByLabelText(/Tên đăng nhập \/ Email|Username \/ Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Biệt danh|Nickname/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Tên thật|Real Name/i)).toBeInTheDocument();
  });

  it('transitions to guest login mode when Login Guest is clicked', () => {
    render(<GuestJoinModal {...defaultProps} />);
    const loginBtn = screen.getByRole('button', {
      name: /Đăng Nhập Khách Cũ|Login Old Guest Account/i,
    });
    fireEvent.click(loginBtn);

    expect(
      screen.getByLabelText(/Username \/ Old Email|Tên đăng nhập \/ Email cũ/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /GUEST SIGN IN|Đăng Nhập/i })).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn();
    render(<GuestJoinModal {...defaultProps} onClose={onClose} />);
    const closeBtn = screen.getByLabelText(/Đóng|Close/i);
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
