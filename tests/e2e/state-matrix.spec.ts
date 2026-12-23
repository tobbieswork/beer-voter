import { test, expect } from '@playwright/test';
import { registerGuest, createEvent, signInAs } from './helpers';

// Spec 003 M4: ma trận trạng thái (loading / lỗi / không tìm thấy / offline) cho từng màn hình.
test.describe('Trang kèo: không tìm thấy, lỗi, thử lại (A-2)', () => {
  test('404 hiện trang không tìm thấy kèo, có nút về Lounge', async ({ page }) => {
    await page.goto('/events/khong-ton-tai');
    await expect(page.getByRole('heading', { name: 'Không tìm thấy kèo này' })).toBeVisible();
    await page.getByRole('button', { name: 'Về Lounge' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('lỗi server hiện thông báo tại chỗ, bấm Thử lại thì tải được', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ Lỗi');
    const ev = await createEvent(request, host);
    let fail = true;
    await page.route(`**/api/events/${ev.id}`, (route) => {
      if (fail) return route.fulfill({ status: 500, body: '{}' });
      return route.continue();
    });
    await page.goto(`/events/${ev.id}`);
    await expect(page.getByRole('heading', { name: 'Không tải được kèo' })).toBeVisible();
    fail = false;
    await page.getByRole('button', { name: 'Thử lại' }).click();
    await expect(page.getByRole('heading', { name: ev.title })).toBeVisible();
  });

  test('PIN 403 vẫn hiện bước nhập PIN tại chỗ', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ PIN');
    const ev = await createEvent(request, host, { partyPin: '123456' });
    await page.goto(`/events/${ev.id}`);
    await expect(page.getByRole('textbox', { name: 'Số thứ 1 trong mã PIN 6 số' })).toBeVisible();
  });
});
test.describe('Trang kèo: offline', () => {
  test('mất mạng hiện Banner kết nối lại kèm ghi chú thao tác chờ gửi', async ({
    page,
    context,
    request,
  }) => {
    const host = await registerGuest(request, 'Chủ Offline');
    const ev = await createEvent(request, host);
    await signInAs(page, host);
    await page.goto(`/events/${ev.id}`);
    await expect(page.getByRole('heading', { name: ev.title })).toBeVisible();
    await context.setOffline(true);
    await expect(
      page.getByRole('status').filter({ hasText: 'Thao tác của bạn sẽ được gửi' })
    ).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByText('Thao tác của bạn sẽ được gửi')).toBeHidden();
  });
});

for (const path of ['/', '/mine']) {
  test.describe(`Danh sách kèo ${path}: loading, lỗi, offline`, () => {
    test('đang tải hiện Skeleton, rồi hiện nội dung', async ({ page }) => {
      await page.route('**/api/events', async (route) => {
        await new Promise((r) => setTimeout(r, 600));
        await route.continue();
      });
      await page.goto(path);
      await expect(
        page.getByRole('status', { name: 'Đang tải danh sách kèo' }).first()
      ).toBeVisible();
      await expect(page.getByRole('status', { name: 'Đang tải danh sách kèo' })).toHaveCount(0);
    });

    test('lỗi server hiện thông báo tại chỗ, Thử lại tải được', async ({ page }) => {
      let fail = true;
      await page.route('**/api/events', (route) => {
        if (fail) return route.fulfill({ status: 500, body: '{}' });
        return route.continue();
      });
      await page.goto(path);
      await expect(
        page.getByRole('heading', { name: 'Không tải được danh sách kèo' })
      ).toBeVisible();
      fail = false;
      await page.getByRole('button', { name: 'Thử lại' }).click();
      await expect(
        page.getByRole('heading', { name: 'Không tải được danh sách kèo' })
      ).toBeHidden();
    });

    test('mất mạng hiện Banner', async ({ page, context }) => {
      await page.goto(path);
      await expect(page.getByRole('search').or(page.getByRole('searchbox'))).toBeVisible();
      await context.setOffline(true);
      await expect(page.getByText('Mất kết nối. Đang kết nối lại…')).toBeVisible();
      await context.setOffline(false);
      await expect(page.getByText('Mất kết nối. Đang kết nối lại…')).toBeHidden();
    });
  });
}

test.describe('Trang /join: offline', () => {
  test('mất mạng khoá nút Vào và hiện gợi ý', async ({ page, context }) => {
    await page.goto('/join');
    await expect(page.getByRole('button', { name: 'Vào', exact: true })).toBeEnabled();
    await context.setOffline(true);
    await expect(page.getByRole('button', { name: 'Vào', exact: true })).toBeDisabled();
    await expect(page.getByText('Đang mất kết nối. Hãy kết nối lại rồi bấm Vào.')).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByRole('button', { name: 'Vào', exact: true })).toBeEnabled();
  });
});
