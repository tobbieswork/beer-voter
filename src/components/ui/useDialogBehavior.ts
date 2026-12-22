import { RefObject, useEffect, useRef } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Số hộp thoại đang mở, để chỉ mở khoá cuộn khi hộp cuối cùng đóng
let openCount = 0;

interface Options {
  isOpen: boolean;
  onClose?: () => void;
  // Phần tử được focus khi mở (mặc định: phần tử focus được đầu tiên)
  initialFocusRef?: RefObject<HTMLElement | null>;
}

// Hành vi chung của Modal/Sheet/ConfirmDialog: focus trap, Esc, khoá cuộn, trả focus.
export function useDialogBehavior(panelRef: RefObject<HTMLElement | null>, opts: Options) {
  const { isOpen, onClose, initialFocusRef } = opts;
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;

    const focusables = () =>
      panel ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];

    const preferred = panel?.querySelector<HTMLElement>('[data-autofocus]');
    const target = initialFocusRef?.current ?? preferred ?? focusables()[0] ?? panel;
    target?.focus();

    openCount += 1;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onCloseRef.current) {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panel.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panel.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      openCount = Math.max(0, openCount - 1);
      if (openCount === 0) document.body.style.overflow = '';
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, [isOpen, panelRef, initialFocusRef]);
}
