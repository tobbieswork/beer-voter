import { createContext, useContext } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastOptions {
  type?: ToastType;
}

export interface ToastApi {
  show: (message: string, options?: ToastOptions) => void;
}

export const TOAST_DURATION_MS = 4000;
export const TOAST_MAX_VISIBLE = 3;

export const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast phải dùng bên trong <ToastProvider>');
  return ctx;
}
