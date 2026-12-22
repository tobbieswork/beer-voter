import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import {
  ToastContext,
  ToastOptions,
  ToastType,
  TOAST_DURATION_MS,
  TOAST_MAX_VISIBLE,
} from './toastContext';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

const typeClasses: Record<ToastType, string> = {
  success: 'border-green',
  error: 'border-red',
  info: 'border-glass-active',
};

const typeIcon: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 aria-hidden="true" className="w-5 h-5 shrink-0 text-green" />,
  error: <AlertTriangle aria-hidden="true" className="w-5 h-5 shrink-0 text-red" />,
  info: <Info aria-hidden="true" className="w-5 h-5 shrink-0 text-gold-text" />,
};

// Thông báo ngắn không chặn màn hình, thay cho alert(). Mỗi toast có timer riêng (sửa K-13).
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const itemsRef = useRef<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const commit = useCallback((next: ToastItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  const clearTimer = (id: number) => {
    const t = timers.current.get(id);
    if (t) clearTimeout(t);
    timers.current.delete(id);
  };

  const dismiss = useCallback(
    (id: number) => {
      clearTimer(id);
      commit(itemsRef.current.filter((t) => t.id !== id));
    },
    [commit]
  );

  const show = useCallback(
    (message: string, options?: ToastOptions) => {
      const type = options?.type ?? 'info';
      if (itemsRef.current.some((t) => t.message === message && t.type === type)) return;
      const id = nextId.current++;
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), TOAST_DURATION_MS)
      );
      const next = [...itemsRef.current, { id, message, type }];
      // Quá số lượng thì bỏ cái cũ nhất
      while (next.length > TOAST_MAX_VISIBLE) {
        const dropped = next.shift();
        if (dropped) clearTimer(dropped.id);
      }
      commit(next);
    },
    [commit, dismiss]
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((t) => clearTimeout(t));
      map.clear();
    };
  }, []);

  const api = useMemo(() => ({ show }), [show]);

  const renderItem = (t: ToastItem) => (
    <div
      key={t.id}
      className={`pointer-events-auto flex max-w-[min(92vw,480px)] items-center gap-2.5 rounded-full border bg-bg-secondary px-5 py-3 text-sm font-semibold text-text-primary shadow-gold animate-fade-in ${typeClasses[t.type]}`}
    >
      {typeIcon[t.type]}
      <span>{t.message}</span>
    </div>
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(6rem,calc(env(safe-area-inset-bottom)+5rem))] z-[10000] flex flex-col items-center gap-2 px-4">
        <div role="status" aria-live="polite" className="flex flex-col items-center gap-2">
          {items.filter((t) => t.type !== 'error').map(renderItem)}
        </div>
        <div role="alert" aria-live="assertive" className="flex flex-col items-center gap-2">
          {items.filter((t) => t.type === 'error').map(renderItem)}
        </div>
      </div>
    </ToastContext.Provider>
  );
};
