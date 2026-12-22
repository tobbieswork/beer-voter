import { test, expect, Page } from '@playwright/test';
import { registerGuest, signInAs, trackConsoleErrors } from './helpers';

// Mở popup QR (trên điện thoại nút nằm trong menu) và lấy link đăng nhập từ phản hồi server
async function openQrAndGetLink(page: Page): Promise<string> {
  const direct = page.getByRole('button', { name: 'Đăng nhập thiết bị khác bằng QR' }).first();
  const responsePromise = page.waitForResponse((r) => r.url().endsWith('/api/auth/device-link'));
  if (await direct.isVisible()) {
    await direct.click();
  } else {
    await page.getByRole('button', { name: /menu/i }).first().click();
    await page.getByRole('button', { name: /QR/ }).first().click();
  }
  const res = await responsePromise;
  expect(res.status()).toBe(200);
  const { code } = (await res.json()) as { code: string };
  return `/?link=${encodeURIComponent(code)}`;
}

const nickname = (page: Page) =>
  page.evaluate(() => localStorage.getItem('beervote_user_nickname'));

test.describe('Đăng nhập thiết bị khác bằng QR', () => {
  test('popup hiện đủ trong màn hình, QR không chứa token, link đăng nhập được đúng 1 lần', async ({
    page,
    browser,
    request,
  }, info) => {
    const errors = trackConsoleErrors(page);
    const owner = await registerGuest(request, 'Chủ Máy A');
    await signInAs(page, owner);
    await page.goto('/');

    const link = await openQrAndGetLink(page);
    const dialog = page.getByRole('dialog', { name: 'Đăng nhập thiết bị khác bằng QR' });
    await expect(dialog.getByRole('img', { name: /Mã QR/ })).toBeVisible();
    await expect(dialog.getByText(/Mã hết hạn sau \d:\d\d/)).toBeVisible();

    // Popup nằm trọn trong khung nhìn (trước đây bị header cắt mất phần trên)
    const box = await dialog.boundingBox();
    const vp = page.viewportSize();
    expect(box && vp && box.y >= 0 && box.y + box.height <= vp.height + 1).toBeTruthy();

    // Link chỉ chứa mã ngắn, không chứa token hay thông tin tài khoản
    expect(link).not.toContain(owner.token);
    expect(link.length).toBeLessThan(60);

    // Thiết bị B mở link thì đăng nhập đúng tài khoản A
    const ctxB = await browser.newContext({ ...info.project.use });
    const b = await ctxB.newPage();
    await b.goto(link);
    await expect(b.getByText('Đã đăng nhập bằng mã QR!')).toBeVisible();
    expect(await nickname(b)).toBe('Chủ Máy A');
    await expect(b).not.toHaveURL(/link=/);

    // Dùng lại link lần 2 thì bị từ chối
    const ctxC = await browser.newContext({ ...info.project.use });
    const c = await ctxC.newPage();
    await c.goto(link);
    await expect(c.getByText(/đã hết hạn hoặc đã được dùng/)).toBeVisible();
    expect(await nickname(c)).toBeNull();

    await ctxB.close();
    await ctxC.close();
    expect(errors.filter((e) => !/accounts\.google|Failed to load resource/i.test(e))).toEqual([]);
  });

  test('thiết bị đang đăng nhập tài khoản khác thì hỏi trước khi chuyển', async ({
    page,
    browser,
    request,
  }, info) => {
    const owner = await registerGuest(request, 'Chủ Máy A2');
    const other = await registerGuest(request, 'Người Khác B2');
    await signInAs(page, owner);
    await page.goto('/');
    const link = await openQrAndGetLink(page);

    const ctxB = await browser.newContext({ ...info.project.use });
    const b = await ctxB.newPage();
    await signInAs(b, other);
    await b.goto(link);
    const confirm = b.getByRole('alertdialog', { name: 'Chuyển tài khoản?' });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Chuyển tài khoản' }).click();
    await expect(confirm).toHaveCount(0);
    await expect.poll(() => nickname(b)).toBe('Chủ Máy A2');
    await ctxB.close();
  });

  test('chưa có token hợp lệ thì server từ chối tạo mã', async ({ request }) => {
    const res = await request.post('/api/auth/device-link', {
      headers: { Authorization: 'Bearer sai-token' },
    });
    expect(res.status()).toBe(401);
  });
});
