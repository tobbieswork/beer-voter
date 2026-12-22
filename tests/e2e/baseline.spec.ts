import { test, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { registerGuest, createEvent, signInAs, seriousA11yViolations, AxeSummary } from './helpers';

/*
 * Ghi lại ảnh chụp và lỗi a11y của 5 màn hình chính để so trước/sau ở mỗi cổng duyệt.
 * Không fail khi có lỗi a11y: đây là số liệu nền. Chạy: npm run e2e:baseline
 * BASELINE_DIR chọn thư mục lưu (mặc định .../baseline/before).
 */

const OUT = path.resolve(
  process.env.BASELINE_DIR ?? 'docs/specs/003-ui-ux-standardization/baseline/before'
);

async function capture(
  page: Page,
  name: string,
  project: string,
  report: Record<string, AxeSummary[]>
) {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(400);
  fs.mkdirSync(OUT, { recursive: true });
  await page.screenshot({
    path: path.join(OUT, `${project}-${name}.png`),
    fullPage: true,
    animations: 'disabled',
  });
  report[`${project}/${name}`] = await seriousA11yViolations(page);
}

test('@baseline chụp 5 màn hình chính', async ({ page, request }, testInfo) => {
  test.setTimeout(90_000);
  const project = testInfo.project.name;
  const report: Record<string, AxeSummary[]> = {};

  const host = await registerGuest(request, 'Chủ Baseline');
  const ev = await createEvent(request, host, {
    title: 'Họp mặt cuối tuần 🍻',
    dates: ['2030-01-04T19:30', '2030-01-05T18:00'],
    places: ['Bia Hơi Bờ Sông', 'Quán Lẩu Dê'],
    beers: ['Bia hơi Hà Nội', 'IPA thủ công'],
  });
  const locked = await createEvent(request, host, {
    title: 'Mừng lương về 🎉',
    dates: ['2030-01-10T19:00'],
  });
  await signInAs(page, host);

  await page.goto('/');
  await capture(page, '1-lounge', project, report);

  await page.getByRole('button', { name: /Tạo Tiệc Mới/ }).click();
  await capture(page, '2-create', project, report);
  await page.keyboard.press('Escape');

  await page.goto(`/events/${ev.id}`);
  await page.getByRole('heading', { level: 2, name: ev.title }).waitFor();
  await capture(page, '3-event-voting', project, report);

  await page.goto(`/events/${locked.id}`);
  await page.getByRole('button', { name: /Chốt Tiệc/ }).click();
  await page.getByRole('button', { name: /Xác Nhận Chốt Luôn/ }).click();
  await page.getByText(/KÈO NÂNG LY ĐÃ CHỐT/).waitFor();
  await capture(page, '4-event-locked', project, report);

  const pinEv = await createEvent(request, host, { title: 'Kèo kín', partyPin: '135790' });
  const anon = await page
    .context()
    .browser()!
    .newContext({ ...testInfo.project.use });
  const anonPage = await anon.newPage();
  await anonPage.goto(`/events/${pinEv.id}`);
  await anonPage.getByText('Nhập mã PIN').first().waitFor();
  await capture(anonPage, '5-pin-gate', project, report);
  await anon.close();

  fs.writeFileSync(path.join(OUT, `${project}-a11y.json`), JSON.stringify(report, null, 2) + '\n');
});
