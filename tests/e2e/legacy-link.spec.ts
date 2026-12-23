import { test, expect } from '@playwright/test';
import { registerGuest, createEvent, signInAs } from './helpers';

// K-17: link cũ /?eventId=<id> phải chuyển (replace) sang /events/<id>, giữ nguyên các cờ khác.
test.describe('Link cũ /?eventId= (K-17)', () => {
  test('chuyển sang /events/<id> bằng replace', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ Link Cũ');
    const ev = await createEvent(request, host);
    await signInAs(page, host);
    await page.goto('/mine');
    await page.goto(`/?eventId=${ev.id}`);
    await expect(page).toHaveURL(new RegExp(`/events/${ev.id}$`));
    await expect(page.getByRole('heading', { name: ev.title })).toBeVisible();
    // replace: Back không quay lại URL cũ mà về trang trước đó
    await page.goBack();
    await expect(page).toHaveURL(/\/mine$/);
  });

  test('giữ các cờ khác trong query (githubLogin, googleLogin)', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ Cờ OAuth');
    const ev = await createEvent(request, host);
    await signInAs(page, host);
    // Chặn lệnh đổi phiên để cờ còn nguyên, kiểm tra được URL sau chuyển hướng
    await page.route('**/api/auth/session', (route) => route.fulfill({ status: 401, body: '{}' }));
    await page.goto(`/?eventId=${ev.id}&githubLogin=true&googleLogin=true`);
    await expect(page).toHaveURL(new RegExp(`/events/${ev.id}\\?`));
    const url = new URL(page.url());
    expect(url.searchParams.get('githubLogin')).toBe('true');
    expect(url.searchParams.get('googleLogin')).toBe('true');
    expect(url.searchParams.has('eventId')).toBe(false);
  });
});
