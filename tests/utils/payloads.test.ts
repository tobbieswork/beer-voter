import { describe, it, expect } from 'vitest';
import { buildOptionPayload, buildCommentPayload } from '../../src/utils/payloads';
import { User } from '../../src/types';

const user = {
  id: 'u1',
  name: 'Bia Thủ (Nam)',
  nickname: 'Bia Thủ',
  realName: 'Nam',
  username: 'nam',
  authMethod: 'guest',
} as User;

describe('payloads', () => {
  it('dựng payload đề xuất đúng như EventDetail gửi trước đây', () => {
    expect(buildOptionPayload(user, 'e1', 'location', 'Quán A')).toEqual({
      eventId: 'e1',
      optType: 'location',
      value: 'Quán A',
      creatorId: 'u1',
      creatorName: 'Bia Thủ (Nam)',
      userNickname: 'Bia Thủ',
      userRealName: 'Nam',
      userEmail: '',
    });
  });

  it('dựng payload bình luận, nickname rỗng thì dùng name', () => {
    const p = buildCommentPayload({ ...user, nickname: '' }, 'e1', 'Chốt!');
    expect(p.userNickname).toBe('Bia Thủ (Nam)');
    expect(p.content).toBe('Chốt!');
    expect(p.userId).toBe('u1');
  });
});
