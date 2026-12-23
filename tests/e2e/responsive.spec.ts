import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { registerGuest, createEvent, signInAs } from './helpers';

// Spec 003 M5: không tràn ngang ở 360 / 480 / 768 / 1024 px.
// Đặt SHOTS_DIR để lưu ảnh chụp cho việc xem bằng mắt.
const WIDTHS = [360, 480, 768, 1024];
const SHOTS = process.env.SHOTS_DIR;

test.describe('Responsive: không tràn ngang', () => {
  for (const width of WIDTHS) {
    test(`${width}px`, async ({ page, request }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop', 'chỉ cần chạy một lần');
      test.setTimeout(60_000);
      await page.setViewportSize({ width, height: 800 });
      const host = await registerGuest(request, 'Chủ Responsive');
      const ev = await createEvent(request, host, { title: 'Họp mặt cuối tuần 🍻' });
      await signInAs(page, host);
      const routes = ['/', '/mine', '/join', '/new', `/events/${ev.id}`, '/khong-co-trang-nay'];
      for (const route of routes) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        const { scroll, inner } = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          inner: window.innerWidth,
        }));
        expect(scroll, `${route} @${width}`).toBeLessThanOrEqual(inner);
        const dock = page.getByRole('navigation').filter({ hasText: 'Kèo Của Tôi' });
        if (await dock.count()) {
          const fits = await dock.first().evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
          expect(fits, `thanh điều hướng ${route} @${width}`).toBe(true);
        }
        if (SHOTS) {
          fs.mkdirSync(SHOTS, { recursive: true });
          const name = route.startsWith('/events') ? 'event' : route.replace(/\W/g, '') || 'lounge';
          await page.screenshot({
            path: path.join(SHOTS, `${width}-${name}.png`),
            fullPage: true,
            animations: 'disabled',
          });
        }
      }
    });
  }
});
