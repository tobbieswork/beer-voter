import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    // tests/e2e do Playwright chạy (npm run e2e), không phải vitest
    exclude: ['**/node_modules/**', 'tests/e2e/**'],
  },
});
