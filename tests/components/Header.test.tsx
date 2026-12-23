import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders as render } from '../test-utils';
import i18n from '../../src/i18n';
import Header from '../../src/components/Header';
import { User } from '../../src/types';

const user: User = {
  id: 'u1',
  name: 'An',
  nickname: 'An',
  realName: 'Nguyễn An',
  username: 'an',
  avatar: '',
};

beforeEach(async () => {
  await i18n.changeLanguage('vi');
});

describe('Header', () => {
  it('khách: có nút Đăng Nhập gọi onSignIn', () => {
    const onSignIn = vi.fn();
    render(<Header currentUser={null} onGoHome={vi.fn()} onSignIn={onSignIn} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng Nhập' })[0]);
    expect(onSignIn).toHaveBeenCalled();
  });

  it('nút logo về trang chủ', () => {
    const onGoHome = vi.fn();
    render(<Header currentUser={null} onGoHome={onGoHome} />);
    fireEvent.click(screen.getByRole('button', { name: 'Trở về trang chủ' }));
    expect(onGoHome).toHaveBeenCalled();
  });

  it('đổi ngôn ngữ: nhãn nói rõ sẽ sang ngôn ngữ nào, bấm thì đổi', async () => {
    render(<Header currentUser={null} onGoHome={vi.fn()} />);
    const toggle = screen.getAllByRole('button', { name: 'Switch to English' })[0];
    expect(toggle).toHaveTextContent('EN');
    fireEvent.click(toggle);
    expect(i18n.language).toBe('en');
    expect(screen.getAllByRole('button', { name: 'Chuyển sang Tiếng Việt' })[0]).toHaveTextContent(
      'VI'
    );
  });

  it('đã đăng nhập: có nút QR và Đăng xuất', () => {
    const onSignOut = vi.fn();
    render(<Header currentUser={user} onGoHome={vi.fn()} onSignOut={onSignOut} />);
    expect(
      screen.getAllByRole('button', { name: 'Đăng nhập thiết bị khác bằng QR' }).length
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng xuất' })[0]);
    expect(onSignOut).toHaveBeenCalled();
  });

  it('menu di động mở bằng nút menu và đóng bằng Escape', () => {
    render(<Header currentUser={null} onGoHome={vi.fn()} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Mở menu' }));
    expect(screen.getByRole('button', { name: 'Đóng menu' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Mở menu' })).toBeInTheDocument();
  });
});
