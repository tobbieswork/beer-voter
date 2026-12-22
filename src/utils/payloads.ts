import { User, OptionPayload, CommentPayload } from '../types';

// Dựng payload gửi qua WebSocket từ người dùng hiện tại (dùng chung cho EventDetail và
// cho thao tác được thực hiện tiếp sau khi đăng nhập)
export function buildOptionPayload(
  user: User,
  eventId: string,
  optType: OptionPayload['optType'],
  value: string
): OptionPayload {
  return {
    eventId,
    optType,
    value,
    creatorId: user.id,
    creatorName: user.name,
    userNickname: user.nickname || user.name,
    userRealName: user.realName || '',
    userEmail: user.email || '',
  };
}

export function buildCommentPayload(user: User, eventId: string, content: string): CommentPayload {
  return {
    eventId,
    userId: user.id,
    userName: user.name,
    userRole: user.role,
    content,
    userNickname: user.nickname || user.name,
    userRealName: user.realName || '',
    userEmail: user.email || '',
  };
}
