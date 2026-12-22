import { defineConfig, devices } from '@playwright/test';

// Test E2E chạy trên bản build production, server bind 127.0.0.1, DB là file riêng
const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  },
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' },
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    // DB rỗng mỗi lần khởi động server; mỗi test tự tạo dữ liệu qua API
    command: 'node tests/e2e/reset-db.mjs && npm run build && npx tsx server/index.ts',
    url: `${BASE_URL}/api/ping`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      PORT: String(PORT),
      HOST: '127.0.0.1',
      DB_FILE: 'test-results/e2e-db.json',
      NODE_ENV: 'test',
      SUPABASE_URL: '',
      SUPABASE_KEY: '',
      REDIS_URL: '',
      JWT_SECRET: 'e2e-only-secret',
      E2E_DISABLE_RATE_LIMIT: '1',
    },
  },
});
