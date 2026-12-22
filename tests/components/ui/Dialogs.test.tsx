import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import React, { useState } from 'react';
import { Modal } from '../../../src/components/ui/Modal';
import { ConfirmDialog } from '../../../src/components/ui/ConfirmDialog';
import { Sheet } from '../../../src/components/ui/Sheet';

function Harness({ initialOpen = false }: { initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Mở
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Hộp thoại">
        <button type="button">Nút A</button>
        <button type="button">Nút B</button>
      </Modal>
    </>
  );
}

const tab = (shift = false) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Tab', shiftKey: shift });

describe('Modal: quản lý focus (a11y audit vấn đề 2)', () => {
  it('mở thì focus vào trong hộp thoại, đóng thì trả focus về nút đã mở', () => {
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Mở' });
    opener.focus();
    act(() => opener.click());
    const dialog = screen.getByRole('dialog', { name: 'Hộp thoại' });
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('Tab và Shift+Tab không thoát ra ngoài hộp thoại', () => {
    render(<Harness initialOpen />);
    const dialog = screen.getByRole('dialog');
    const focusables = Array.from(dialog.querySelectorAll<HTMLElement>('button'));
    const last = focusables[focusables.length - 1];
    last.focus();
    tab();
    expect(focusables[0]).toHaveFocus();
    tab(true);
    expect(last).toHaveFocus();
  });

  it('ưu tiên focus phần tử có data-autofocus (ví dụ ô PIN đầu) thay vì nút Đóng', () => {
    render(
      <Modal isOpen onClose={vi.fn()} title="PIN">
        <input aria-label="Ô đầu" data-autofocus />
      </Modal>
    );
    expect(screen.getByLabelText('Ô đầu')).toHaveFocus();
  });

  it('khoá cuộn trang nền khi mở', () => {
    const { unmount } = render(<Harness initialOpen />);
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('có tiêu đề thì dùng aria-labelledby', () => {
    render(<Harness initialOpen />);
    const dialog = screen.getByRole('dialog');
    const labelId = dialog.getAttribute('aria-labelledby');
    expect(labelId).toBeTruthy();
    expect(document.getElementById(labelId as string)).toHaveTextContent('Hộp thoại');
  });
});

describe('ConfirmDialog', () => {
  it('hiện tiêu đề, hậu quả, và gọi đúng hành động', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        isOpen
        title="Xoá kèo?"
        message="Mọi vote và bình luận sẽ mất."
        confirmLabel="Xoá kèo"
        cancelLabel="Giữ lại"
        destructive
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    expect(screen.getByRole('alertdialog', { name: 'Xoá kèo?' })).toBeInTheDocument();
    expect(screen.getByText('Mọi vote và bình luận sẽ mất.')).toBeInTheDocument();
    // Hành động phá huỷ: focus mặc định vào nút an toàn
    expect(screen.getByRole('button', { name: 'Giữ lại' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Xoá kèo' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Giữ lại' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('đang xử lý thì khoá nút xác nhận', () => {
    render(
      <ConfirmDialog
        isOpen
        title="Chốt?"
        confirmLabel="Chốt"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        isLoading
      />
    );
    expect(screen.getByRole('button', { name: /Chốt/ })).toBeDisabled();
  });
});

describe('Sheet', () => {
  it('là dialog có tên, đóng bằng Esc', () => {
    const onClose = vi.fn();
    render(
      <Sheet isOpen onClose={onClose} title="Chốt kèo">
        <p>Nội dung</p>
      </Sheet>
    );
    expect(screen.getByRole('dialog', { name: 'Chốt kèo' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});
