import { describe, it, expect } from 'vitest';
import {
  createDeviceLinkCode,
  redeemDeviceLinkCode,
  DEVICE_LINK_TTL_MS,
} from '../../server/utils/deviceLink';

describe('mã liên kết thiết bị', () => {
  it('đổi được đúng 1 lần', () => {
    const { code } = createDeviceLinkCode('usr_a');
    expect(redeemDeviceLinkCode(code)).toBe('usr_a');
    expect(redeemDeviceLinkCode(code)).toBeNull();
  });

  it('hết hạn sau TTL', () => {
    const now = 1_000_000;
    const { code } = createDeviceLinkCode('usr_b', now);
    expect(redeemDeviceLinkCode(code, now + DEVICE_LINK_TTL_MS + 1)).toBeNull();
  });

  it('tạo mã mới thì mã cũ của cùng người hết tác dụng', () => {
    const first = createDeviceLinkCode('usr_c');
    const second = createDeviceLinkCode('usr_c');
    expect(redeemDeviceLinkCode(first.code)).toBeNull();
    expect(redeemDeviceLinkCode(second.code)).toBe('usr_c');
  });

  it('mã đủ dài và không đoán được', () => {
    const a = createDeviceLinkCode('usr_d').code;
    const b = createDeviceLinkCode('usr_e').code;
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(24);
    expect(redeemDeviceLinkCode('khong-ton-tai')).toBeNull();
  });
});
