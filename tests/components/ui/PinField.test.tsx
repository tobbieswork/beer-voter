import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import i18n from '../../../src/i18n';
import { render, screen, fireEvent } from '@testing-library/react';
import React, { useState } from 'react';
import { PinField } from '../../../src/components/ui/PinField';

function Controlled({ onComplete }: { onComplete?: (pin: string) => void }) {
  const [v, setV] = useState('');
  return <PinField label="Mã PIN" value={v} onChange={setV} onComplete={onComplete} />;
}

const digit = (n: number) => screen.getByRole('textbox', { name: `Số thứ ${n} trong mã PIN 6 số` });

describe('PinField', () => {
  let prev = 'en';
  beforeAll(async () => {
    prev = i18n.language;
    await i18n.changeLanguage('vi');
  });
  afterAll(async () => {
    await i18n.changeLanguage(prev);
  });

  it('6 ô có nhãn tiếng Việt (K-9) và nhóm có tên', () => {
    render(<Controlled />);
    expect(screen.getByRole('group', { name: 'Mã PIN' })).toBeInTheDocument();
    for (let i = 1; i <= 6; i++) expect(digit(i)).toBeInTheDocument();
    expect(digit(1)).toHaveAttribute('inputmode', 'numeric');
    expect(digit(1)).toHaveAttribute('autocomplete', 'one-time-code');
  });

  it('nhập số tự chuyển ô, bỏ ký tự không phải số', () => {
    render(<Controlled />);
    fireEvent.change(digit(1), { target: { value: 'a' } });
    expect(digit(1)).toHaveValue('');
    fireEvent.change(digit(1), { target: { value: '4' } });
    expect(digit(1)).toHaveValue('4');
    expect(digit(2)).toHaveFocus();
  });

  it('dán 6 số điền đủ và gọi onComplete đúng 1 lần', () => {
    const onComplete = vi.fn();
    render(<Controlled onComplete={onComplete} />);
    fireEvent.paste(digit(1), { clipboardData: { getData: () => '12 34-56' } });
    expect(digit(6)).toHaveValue('6');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('123456');
  });

  it('Backspace ở ô trống lùi về ô trước và xoá số đó', () => {
    render(<Controlled />);
    fireEvent.change(digit(1), { target: { value: '1' } });
    fireEvent.change(digit(2), { target: { value: '2' } });
    fireEvent.keyDown(digit(3), { key: 'Backspace' });
    expect(digit(2)).toHaveFocus();
    expect(digit(2)).toHaveValue('');
  });

  it('phím mũi tên di chuyển giữa các ô', () => {
    render(<Controlled />);
    digit(3).focus();
    fireEvent.keyDown(digit(3), { key: 'ArrowLeft' });
    expect(digit(2)).toHaveFocus();
    fireEvent.keyDown(digit(2), { key: 'ArrowRight' });
    expect(digit(3)).toHaveFocus();
  });

  it('hiện lỗi và đánh dấu aria-invalid trên các ô', () => {
    render(<PinField label="Mã PIN" value="" onChange={() => {}} error="Sai mã PIN" />);
    expect(screen.getByText('Sai mã PIN')).toBeInTheDocument();
    expect(digit(1)).toHaveAttribute('aria-invalid', 'true');
  });
});
