import { APIRequestContext, Page, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export interface TestUser {
  id: string;
  nickname: string;
  realName: string;
  username: string;
  token: string;
}

let counter = 0;
const uniq = () => `${Date.now().toString(36)}${(counter++).toString(36)}`;

// Đăng ký tài khoản khách qua API (nhanh hơn đi qua UI cho các luồng không test đăng nhập)
export async function registerGuest(
  request: APIRequestContext,
  nickname = 'Tester'
): Promise<TestUser> {
  const username = `e2e_${uniq()}`;
  const res = await request.post('/api/auth/register-guest', {
    data: { nickname, realName: 'E2E User', username, password: 'pass1234' },
  });
  expect(res.status()).toBe(201);
  return (await res.json()) as TestUser;
}

export interface CreatedEvent {
  id: string;
  title: string;
}

export async function createEvent(
  request: APIRequestContext,
  creator: TestUser,
  opts: {
    title?: string;
    partyPin?: string;
    dates?: string[];
    places?: string[];
    beers?: string[];
  } = {}
): Promise<CreatedEvent> {
  const title = opts.title ?? `Kèo E2E ${uniq()}`;
  const res = await request.post('/api/events', {
    headers: { Authorization: `Bearer ${creator.token}` },
    data: {
      title,
      creatorId: creator.id,
      creatorName: creator.nickname,
      creatorNickname: creator.nickname,
      creatorRealName: creator.realName,
      creatorUsername: creator.username,
      partyPin: opts.partyPin,
      dateOptions: opts.dates ?? ['19:00 Thứ Sáu'],
      locationOptions: opts.places ?? ['Bia hơi Hà Nội'],
      beerOptions: opts.beers ?? ['Bia hơi'],
    },
  });
  expect(res.status()).toBe(201);
  const body = (await res.json()) as CreatedEvent;
  return { id: body.id, title };
}

// Gắn danh tính vào localStorage trước khi trang tải (giống người dùng đã đăng nhập)
export async function signInAs(page: Page, user: TestUser): Promise<void> {
  await page.addInitScript((u) => {
    localStorage.setItem('beervote_user_id', u.id);
    localStorage.setItem('beervote_user_nickname', u.nickname);
    localStorage.setItem('beervote_user_real_name', u.realName);
    localStorage.setItem('beervote_user_username', u.username);
    localStorage.setItem('beervote_user_auth_method', 'guest');
    localStorage.setItem('beervote_auth_token', u.token);
  }, user);
}

// Thu lỗi console để mỗi test khẳng định không có lỗi
export function trackConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

export interface AxeSummary {
  id: string;
  impact: string;
  nodes: number;
}

// Chỉ báo cáo lỗi a11y mức serious/critical
export async function seriousA11yViolations(page: Page): Promise<AxeSummary[]> {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => ({ id: v.id, impact: v.impact ?? '', nodes: v.nodes.length }));
}
