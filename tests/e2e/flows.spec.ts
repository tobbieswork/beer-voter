import { test, expect, Page, Locator } from '@playwright/test';
import {
  registerGuest,
  createEvent,
  signInAs,
  trackConsoleErrors,
  seriousA11yViolations,
} from './helpers';

/*
 * Test đặc tả hành vi HIỆN TẠI (characterization) cho 5 luồng chính F1–F5.
 * Mục đích: khoá lại những gì đang chạy đúng trước khi chuẩn hoá UI.
 * Các chỗ ghi "@current" là hành vi sẽ đổi theo spec 003 (ví dụ: bắt đăng nhập khi mới xem);
 * khi đổi ở M2 thì sửa test cùng commit đó.
 */

async function enterPin(dialog: Locator, pin: string) {
  for (let i = 0; i < pin.length; i++) {
    await dialog.getByRole('textbox', { name: `Số thứ ${i + 1} trong mã PIN 6 số` }).fill(pin[i]);
  }
}

const optionRow = (page: Page, text: string) =>
  page.getByRole('listitem').filter({ hasText: text });

// Bỏ qua lỗi tải tài nguyên Google (không có mạng hoặc client ID trong test).
const IGNORED = [/accounts\.google\.com|gsi|Failed to load resource/i];
const relevant = (errors: string[]) => errors.filter((e) => !IGNORED.some((re) => re.test(e)));

test.describe('Routes (spec 003 T2.3)', () => {
  test('/mine mở thẳng được, nút Back về Lounge', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ Mine');
    const mine = await createEvent(request, host);
    await signInAs(page, host);
    await page.goto('/');
    await page.getByRole('navigation').getByRole('link', { name: 'Kèo Của Tôi' }).click();
    await expect(page).toHaveURL(/\/mine$/);
    await expect(page.getByRole('heading', { name: mine.title })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/mine');
    await expect(page.getByRole('heading', { name: mine.title })).toBeVisible();
  });

  test('/new khi chưa đăng nhập: nhắc đăng nhập và mở hộp đăng nhập', async ({ page }) => {
    await page.goto('/new');
    await expect(page.getByRole('heading', { name: 'Đăng nhập để tạo kèo' })).toBeVisible();
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('dialog', { name: /Vào Sòng Nhậu/ })).toBeVisible();
  });

  test('/new giữ bản nháp khi tải lại; Hủy khi đã nhập dở thì hỏi', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ Nháp');
    await signInAs(page, host);
    await page.goto('/new');
    await page.getByRole('textbox', { name: /Tên Buổi Tiệc/ }).fill('Nháp thử');
    await page.reload();
    await expect(page.getByRole('textbox', { name: /Tên Buổi Tiệc/ })).toHaveValue('Nháp thử');

    await page.getByRole('button', { name: /^Hủy$/ }).click();
    const ask = page.getByRole('alertdialog', { name: /Bỏ bản nháp/ });
    await expect(ask).toBeVisible();
    await ask.getByRole('button', { name: 'Tiếp tục soạn' }).click();
    await expect(page).toHaveURL(/\/new$/);

    await page.getByRole('button', { name: /^Hủy$/ }).click();
    await page.getByRole('button', { name: 'Bỏ bản nháp', exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/new');
    await expect(page.getByRole('textbox', { name: /Tên Buổi Tiệc/ })).toHaveValue('');
  });

  test('/join: mã sai báo lỗi tại ô nhập và ở lại trang', async ({ page }) => {
    await page.goto('/join');
    await page.getByRole('textbox', { name: /Mã phòng/ }).fill('khongcoma');
    await page.getByRole('button', { name: 'Vào', exact: true }).click();
    await expect(page.getByText(/Không tìm thấy kèo với mã này/)).toBeVisible();
    await expect(page).toHaveURL(/\/join$/);
  });

  test('/new, /join và trang không tìm thấy không có lỗi a11y nghiêm trọng', async ({
    page,
    request,
  }) => {
    const host = await registerGuest(request, 'Chủ A11y');
    await signInAs(page, host);
    for (const route of ['/new', '/join', '/khong/co']) {
      await page.goto(route);
      await page.getByRole('heading', { level: 2 }).first().waitFor();
      expect(await seriousA11yViolations(page), route).toEqual([]);
    }
  });

  test('đường dẫn không có thật hiện trang không tìm thấy', async ({ page }) => {
    await page.goto('/khong/co/trang/nay');
    await expect(page.getByRole('heading', { name: 'Không tìm thấy trang' })).toBeVisible();
    await page.getByRole('button', { name: 'Về Lounge' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test('/api/ping báo nơi lưu dữ liệu (test chạy không có Supabase nên là local)', async ({
  request,
}) => {
  const res = await request.get('/api/ping');
  expect(await res.json()).toMatchObject({ status: 'ok', storage: 'local' });
});

test.describe('F1 Lounge', () => {
  test('khách chưa đăng nhập xem được danh sách kèo, không bị hỏi đăng nhập', async ({
    page,
    request,
  }) => {
    const errors = trackConsoleErrors(page);
    const host = await registerGuest(request, 'Chủ F1');
    const ev = await createEvent(request, host);

    await page.goto('/');
    await expect(page.getByRole('button', { name: /Tạo Tiệc Mới/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: ev.title })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(relevant(errors)).toEqual([]);
  });

  test('tab "Kèo Của Tôi" chỉ hiện kèo của người dùng', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ F1b');
    const other = await registerGuest(request, 'Người Khác');
    const mine = await createEvent(request, host);
    const theirs = await createEvent(request, other);
    await signInAs(page, host);

    await page.goto('/');
    await page.getByRole('navigation').getByRole('link', { name: 'Kèo Của Tôi' }).click();
    await expect(page).toHaveURL(/\/mine$/);
    await expect(page.getByRole('heading', { name: mine.title })).toBeVisible();
    await expect(page.getByRole('heading', { name: theirs.title })).toHaveCount(0);
  });
});

test.describe('F2 Tạo kèo', () => {
  test('người đã đăng nhập tạo kèo bằng form và vào trang kèo', async ({ page, request }) => {
    const errors = trackConsoleErrors(page);
    const host = await registerGuest(request, 'Chủ F2');
    await signInAs(page, host);
    const title = `Kèo UI ${Date.now()}`;

    await page.goto('/');
    await page.getByRole('button', { name: /Tạo Tiệc Mới/ }).click();
    await expect(page).toHaveURL(/\/new$/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const dialog = page.locator('main');
    await dialog.getByRole('textbox', { name: /Tên Buổi Tiệc/ }).fill(title);
    await dialog.getByRole('button', { name: /^Hôm nay/ }).click();
    await dialog.getByRole('button', { name: /^Bia Hơi Vỉa Hè/ }).click();
    await dialog.getByRole('button', { name: /^Bia hơi Hà Nội mát lạnh/ }).click();
    await dialog.getByRole('button', { name: /Tạo Tiệc & Chia Sẻ/ }).click();

    // Sau khi tạo: bảng chia sẻ một lần (link + QR); đóng thì bỏ ?created=1
    await expect(page).toHaveURL(/\/events\/[0-9a-f-]{36}\?created=1$/);
    const share = page.getByRole('dialog', { name: /Kèo đã tạo/ });
    await expect(share).toBeVisible();
    await expect(share.getByRole('img', { name: /Mã QR/ })).toBeVisible();
    await expect(share.getByText(/\/events\/[0-9a-f-]{36}$/)).toBeVisible();
    expect(await seriousA11yViolations(page)).toEqual([]);
    await share.getByRole('button', { name: 'Vào kèo' }).click();
    await expect(share).toHaveCount(0);
    await expect(page).toHaveURL(/\/events\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible();

    // Tải lại thì không hiện lại bảng chia sẻ
    await page.reload();
    await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(relevant(errors)).toEqual([]);
  });

  test('@current khách bấm tạo kèo thì mở hộp đăng nhập', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Tạo Tiệc Mới/ }).click();
    await expect(page.getByRole('dialog', { name: /Vào Sòng Nhậu/ })).toBeVisible();
  });

  test('đăng ký tài khoản khách qua UI rồi tiếp tục mở form tạo kèo', async ({ page }) => {
    const username = `ui_${Date.now()}`;
    await page.goto('/');
    await page.getByRole('button', { name: /Tạo Tiệc Mới/ }).click();
    const join = page.getByRole('dialog', { name: /Vào Sòng Nhậu/ });
    await join.getByRole('button', { name: 'Tạo Tài Khoản Khách Mới' }).click();
    await join.getByRole('textbox', { name: /Tên đăng nhập/ }).fill(username);
    await join.getByRole('textbox', { name: /Mật khẩu/ }).fill('pass1234');
    await join.getByRole('textbox', { name: /Tên thật/i }).fill('Người Thử');
    await join.getByRole('textbox', { name: /Biệt Danh/ }).fill('Thử Nghiệm');
    await join.getByRole('button', { name: /XÁC NHẬN ĐĂNG KÝ/ }).click();

    await expect(page).toHaveURL(/\/new$/);
    await expect(page.getByRole('heading', { name: /Tạo Tiệc Mới/ })).toBeVisible();
    // Trên điện thoại header ẩn biệt danh, nên kiểm tra danh tính đã lưu
    expect(await page.evaluate(() => localStorage.getItem('beervote_user_nickname'))).toBe(
      'Thử Nghiệm'
    );
  });
});

test.describe('F3 Mở link / vào kèo', () => {
  test('D3: xem kèo không bị hỏi đăng nhập; bấm vote mới hỏi, đăng ký xong vote được tính', async ({
    page,
    request,
  }) => {
    const host = await registerGuest(request, 'Chủ F3');
    const ev = await createEvent(request, host, { places: ['Quán Hỏi Sau'] });
    await page.goto(`/events/${ev.id}`);
    await expect(page.getByRole('heading', { level: 2, name: ev.title })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await optionRow(page, 'Quán Hỏi Sau')
      .getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
      .click();
    const join = page.getByRole('dialog', { name: /Vào Sòng Nhậu/ });
    await expect(join).toBeVisible();
    await join.getByRole('button', { name: 'Tạo Tài Khoản Khách Mới' }).click();
    await join.getByRole('textbox', { name: /Tên đăng nhập/ }).fill(`d3_${Date.now()}`);
    await join.getByRole('textbox', { name: /Mật khẩu/ }).fill('pass1234');
    await join.getByRole('textbox', { name: /Tên thật/i }).fill('Khách D3');
    await join.getByRole('textbox', { name: /Biệt Danh/ }).fill('Vote Sau');
    await join.getByRole('button', { name: /XÁC NHẬN ĐĂNG KÝ/ }).click();

    // Không cần bấm lại: vote vừa bấm được thực hiện sau khi đăng ký
    await expect(
      optionRow(page, 'Quán Hỏi Sau').getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
    ).toHaveText('1');
  });

  test('D3: bình luận khi chưa đăng nhập được gửi sau khi đăng ký', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ F3c');
    const ev = await createEvent(request, host);
    await page.goto(`/events/${ev.id}`);
    await page.getByRole('textbox', { name: 'Bình luận' }).fill('Tới liền!');
    await page.getByRole('button', { name: 'Gửi' }).click();

    const join = page.getByRole('dialog', { name: /Vào Sòng Nhậu/ });
    await join.getByRole('button', { name: 'Tạo Tài Khoản Khách Mới' }).click();
    await join.getByRole('textbox', { name: /Tên đăng nhập/ }).fill(`d3c_${Date.now()}`);
    await join.getByRole('textbox', { name: /Mật khẩu/ }).fill('pass1234');
    await join.getByRole('textbox', { name: /Tên thật/i }).fill('Khách D3c');
    await join.getByRole('textbox', { name: /Biệt Danh/ }).fill('Nói Sau');
    await join.getByRole('button', { name: /XÁC NHẬN ĐĂNG KÝ/ }).click();

    await expect(page.getByRole('heading', { name: /Bàn Luận \(1\)/ })).toBeVisible();
    await expect(page.getByText('Tới liền!')).toBeVisible();
  });

  test('D3: rời kèo rồi đăng nhập ở nơi khác thì không vote hộ', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ F3d');
    const guest = await registerGuest(request, 'Khách F3d');
    const ev = await createEvent(request, host, { places: ['Quán Rời Đi'] });
    await page.goto(`/events/${ev.id}`);
    await optionRow(page, 'Quán Rời Đi')
      .getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
      .click();
    await expect(page.getByRole('dialog', { name: /Vào Sòng Nhậu/ })).toBeVisible();

    // Người dùng bỏ đi bằng nút Back của trình duyệt, sau đó đăng nhập ở thiết bị này
    await page.goto('/');
    await signInAs(page, guest);
    await page.goto(`/events/${ev.id}`);
    await expect(page.getByRole('heading', { level: 2, name: ev.title })).toBeVisible();
    await page.waitForTimeout(800);
    await expect(
      optionRow(page, 'Quán Rời Đi').getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
    ).toHaveText('0');
  });

  test('K-16: quay về từ đăng nhập Google thì về lại đúng kèo đang xem', async ({
    page,
    request,
  }) => {
    const host = await registerGuest(request, 'Chủ K16');
    const ev = await createEvent(request, host, { places: ['Quán K16'] });
    await page.goto(`/events/${ev.id}`);
    // Mở đăng nhập bằng thao tác vote (nút Đăng Nhập trên điện thoại nằm trong menu)
    await optionRow(page, 'Quán K16')
      .getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
      .click();
    await expect(page.getByRole('dialog', { name: /Vào Sòng Nhậu/ })).toBeVisible();

    // Google redirect đưa trình duyệt về "/?googleLogin=true" (server/routes/auth.ts)
    await page.goto('/?googleLogin=true');
    await expect(page).toHaveURL(new RegExp(`/events/${ev.id}`));
    await expect(page.getByRole('heading', { level: 2, name: ev.title })).toBeVisible();
  });

  test('D3: đóng hộp đăng nhập thì huỷ thao tác', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ F3b');
    const ev = await createEvent(request, host, { places: ['Quán Huỷ'] });
    await page.goto(`/events/${ev.id}`);
    await optionRow(page, 'Quán Huỷ')
      .getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
      .click();
    const join = page.getByRole('dialog', { name: /Vào Sòng Nhậu/ });
    await join
      .getByRole('button', { name: /Đóng|Close/ })
      .first()
      .click();
    await expect(join).toHaveCount(0);
    expect(await page.evaluate(() => sessionStorage.getItem('beervote_pending_intent'))).toBeNull();
  });

  test('kèo có PIN: sai PIN báo lỗi, đúng PIN thì vào được', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ PIN');
    const guest = await registerGuest(request, 'Khách PIN');
    const ev = await createEvent(request, host, { partyPin: '246810' });
    await signInAs(page, guest);

    await page.goto(`/events/${ev.id}`);
    // Bước PIN nằm ngay trên trang (không phải hộp thoại)
    const pinDialog = page.locator('main').filter({ hasText: 'Nhập mã PIN' });
    await expect(pinDialog).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Nhập đủ 6 số là tự gửi, không cần bấm "Xác nhận PIN"
    await enterPin(pinDialog, '111111');
    await expect(pinDialog.getByText('Mã PIN không đúng')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: ev.title })).toHaveCount(0);

    // Sai PIN thì các ô tự xoá; nhập lại từ ô đầu
    await expect(
      pinDialog.getByRole('textbox', { name: 'Số thứ 1 trong mã PIN 6 số' })
    ).toHaveValue('');
    await enterPin(pinDialog, '246810');
    await expect(page.getByRole('heading', { level: 2, name: ev.title })).toBeVisible();
  });

  test('vào kèo bằng mã phòng ở Lounge', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ Mã');
    const ev = await createEvent(request, host);
    await signInAs(page, host);
    await page.goto('/');
    await page.getByRole('link', { name: /Vào bằng mã phòng/ }).click();
    await expect(page).toHaveURL(/\/join$/);
    await page.getByRole('textbox', { name: /Mã phòng/ }).fill(ev.id);
    await page.getByRole('button', { name: 'Vào', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/events/${ev.id}`));
    await expect(page.getByRole('heading', { level: 2, name: ev.title })).toBeVisible();
  });
});

test.describe('F4 Vote, đề xuất, bình luận', () => {
  test('vote cập nhật real-time sang người khác', async ({ page, browser, request }) => {
    const host = await registerGuest(request, 'Chủ F4');
    const voter = await registerGuest(request, 'Người Vote');
    const ev = await createEvent(request, host, { places: ['Quán Test Realtime'] });

    await signInAs(page, voter);
    await page.goto(`/events/${ev.id}`);

    const watcherCtx = await browser.newContext();
    const watcher = await watcherCtx.newPage();
    await signInAs(watcher, host);
    await watcher.goto(`/events/${ev.id}`);
    await expect(
      optionRow(watcher, 'Quán Test Realtime').getByRole('button', {
        name: /Bình chọn|Bỏ bình chọn/,
      })
    ).toHaveText('0');

    await optionRow(page, 'Quán Test Realtime')
      .getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
      .click();
    await expect(
      optionRow(page, 'Quán Test Realtime').getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
    ).toHaveText('1');
    await expect(
      optionRow(watcher, 'Quán Test Realtime').getByRole('button', {
        name: /Bình chọn|Bỏ bình chọn/,
      })
    ).toHaveText('1');
    await watcherCtx.close();
  });

  test('T2.1: khách chưa đăng nhập vẫn nhận cập nhật real-time', async ({
    page,
    browser,
    request,
  }) => {
    const host = await registerGuest(request, 'Chủ T21');
    const ev = await createEvent(request, host, { places: ['Quán Ẩn Danh'] });

    // Khách chưa đăng nhập chỉ xem
    await page.goto(`/events/${ev.id}`);
    await expect(
      optionRow(page, 'Quán Ẩn Danh').getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
    ).toHaveText('0');

    const voterCtx = await browser.newContext();
    const voter = await voterCtx.newPage();
    await signInAs(voter, host);
    await voter.goto(`/events/${ev.id}`);
    await optionRow(voter, 'Quán Ẩn Danh')
      .getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
      .click();

    await expect(
      optionRow(page, 'Quán Ẩn Danh').getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ })
    ).toHaveText('1');
    await voterCtx.close();
  });

  test('đề xuất địa điểm mới và gửi bình luận', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ F4b');
    const ev = await createEvent(request, host);
    await signInAs(page, host);
    await page.goto(`/events/${ev.id}`);
    await expect(page.getByRole('heading', { level: 2, name: ev.title })).toBeVisible();

    await page.getByRole('textbox', { name: /Đề xuất địa điểm mới/ }).fill('Quán Mới Toanh');
    await page
      .getByRole('textbox', { name: /Đề xuất địa điểm mới/ })
      .locator('xpath=following::button[1]')
      .click();
    await expect(optionRow(page, 'Quán Mới Toanh')).toBeVisible();

    // Không chờ: client tự giãn cách thao tác (K-12)
    await page.getByRole('textbox', { name: 'Bình luận' }).fill('Chốt luôn!');
    await page.getByRole('button', { name: 'Gửi' }).click();
    await expect(page.getByText('Chốt luôn!')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Bàn Luận \(1\)/ })).toBeVisible();
  });
});

test.describe('F5 Chốt kèo', () => {
  test('chủ kèo chốt thì kèo khoá, nút vote bị tắt', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ F5');
    const ev = await createEvent(request, host, { dates: ['2030-01-01T19:30'] });
    await signInAs(page, host);
    await page.goto(`/events/${ev.id}`);

    await page.getByRole('button', { name: /Chốt Tiệc/ }).click();
    const dialog = page.getByRole('dialog', { name: /Xác Nhận Chốt/ });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Xác Nhận Chốt Luôn/ }).click();

    await expect(page.getByText(/KÈO NÂNG LY ĐÃ CHỐT/)).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Bình chọn|Bỏ bình chọn/ }).first()
    ).toBeDisabled();
  });

  test('chủ kèo xoá kèo qua hộp xác nhận; mặc định focus nút an toàn', async ({
    page,
    request,
  }) => {
    const host = await registerGuest(request, 'Chủ Xoá');
    const ev = await createEvent(request, host);
    await signInAs(page, host);
    await page.goto(`/events/${ev.id}`);
    await page.getByRole('button', { name: 'Xóa Kèo Này' }).click();

    const dialog = page.getByRole('alertdialog', { name: 'Xoá kèo này?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Giữ lại' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Xoá vĩnh viễn' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: ev.title })).toHaveCount(0);
  });

  test('người không phải chủ kèo không thấy nút chốt', async ({ page, request }) => {
    const host = await registerGuest(request, 'Chủ F5b');
    const guest = await registerGuest(request, 'Khách F5b');
    const ev = await createEvent(request, host);
    await signInAs(page, guest);
    await page.goto(`/events/${ev.id}`);
    await expect(page.getByRole('heading', { level: 2, name: ev.title })).toBeVisible();
    await expect(page.getByRole('button', { name: /Chốt Tiệc/ })).toHaveCount(0);
  });
});
