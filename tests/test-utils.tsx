import React from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { ToastProvider } from '../src/components/ui/Toast';

// Render kèm các provider dùng chung của app (giống main.tsx)
function AppProviders({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

export function renderWithProviders(ui: React.ReactElement, options?: RenderOptions) {
  return render(ui, { wrapper: AppProviders, ...options });
}
