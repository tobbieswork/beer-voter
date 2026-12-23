import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithProviders as render } from '../test-utils';
import React from 'react';
import EventDetail from '../../src/components/EventDetail';
import { EventData, User } from '../../src/types';

describe('EventDetail Characterization Tests', () => {
  const mockUser: User = {
    id: 'user_1',
    name: 'Tèo Nguyễn',
    nickname: 'Bia Thủ Tèo',
    realName: 'Nguyễn Văn Tèo',
    username: 'teo_nguyen',
    role: 'creator',
    avatar: '',
  };

  const mockActiveEvent: EventData = {
    id: 'event_1',
    title: 'Đại Hội Nhậu Cuối Tuần',
    description: 'Anh em tụ tập chill nhé!',
    creatorId: 'user_1',
    creatorName: 'Tèo Nguyễn',
    creatorNickname: 'Bia Thủ Tèo',
    status: 'voting',
    options: [
      {
        id: 'opt_loc',
        eventId: 'event_1',
        type: 'location',
        value: 'Quán Ốc Đêm 77',
        creatorId: 'user_1',
        creatorName: 'Tèo Nguyễn',
        createdAt: '2026-10-10T10:00:00Z',
      },
      {
        id: 'opt_beer',
        eventId: 'event_1',
        type: 'beer',
        value: 'Bia Sài Gòn Special',
        creatorId: 'user_1',
        creatorName: 'Tèo Nguyễn',
        createdAt: '2026-10-10T10:00:00Z',
      },
    ],
    votes: [
      {
        id: 'vote_1',
        eventId: 'event_1',
        optionId: 'opt_loc',
        userId: 'user_1',
        userName: 'Tèo Nguyễn',
        userNickname: 'Bia Thủ Tèo',
        createdAt: '2026-10-10T10:05:00Z',
      },
    ],
    comments: [
      {
        id: 'c_1',
        eventId: 'event_1',
        userId: 'user_1',
        userName: 'Tèo Nguyễn',
        userNickname: 'Bia Thủ Tèo',
        content: 'Có mặt đúng giờ nha anh em!',
        createdAt: '2026-10-10T12:00:00Z',
      },
    ],
    partyPin: '123456',
  };

  const defaultProps = {
    eventId: 'event_1',
    eventData: mockActiveEvent,
    currentUser: mockUser,
    onBack: vi.fn(),
    onVoteToggle: vi.fn(),
    onAddOption: vi.fn(),
    onAddComment: vi.fn(),
    onLockEvent: vi.fn(),
    onUnlockEvent: vi.fn(),
    onDeleteEvent: vi.fn().mockResolvedValue(undefined),
  };

  it('renders event title, creator, options, and comments', () => {
    render(<EventDetail {...defaultProps} />);

    expect(screen.getByText('Đại Hội Nhậu Cuối Tuần')).toBeInTheDocument();
    expect(screen.getByText('Quán Ốc Đêm 77')).toBeInTheDocument();
    expect(screen.getByText('Bia Sài Gòn Special')).toBeInTheDocument();
    expect(screen.getByText('Có mặt đúng giờ nha anh em!')).toBeInTheDocument();
  });

  it('calls onVoteToggle when user clicks vote button', () => {
    render(<EventDetail {...defaultProps} />);

    const voteBtn = screen.getByTitle(/Cancel vote|Hủy bình chọn/i);
    expect(voteBtn).toBeInTheDocument();
    fireEvent.click(voteBtn);

    expect(defaultProps.onVoteToggle).toHaveBeenCalledWith(
      'event_1',
      'opt_loc',
      'user_1',
      'Tèo Nguyễn'
    );
  });

  it('calls onAddComment when comment form is submitted', () => {
    render(<EventDetail {...defaultProps} />);

    const commentInput = screen.getByPlaceholderText(/Write your comment|Viết bình luận/i);
    fireEvent.change(commentInput, { target: { value: 'Chờ xíu đang tới!' } });

    const submitBtn = screen.getByRole('button', { name: /Gửi bình luận|Send/i });
    fireEvent.click(submitBtn);

    expect(defaultProps.onAddComment).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: 'event_1',
        userId: 'user_1',
        content: 'Chờ xíu đang tới!',
      })
    );
  });

  it('renders locked banner and allows opening Bill Splitter modal when locked', () => {
    const lockedEvent: EventData = {
      ...mockActiveEvent,
      status: 'locked',
      finalDateTime: '2026-10-15T19:30',
      finalLocation: 'Quán Ốc Đêm 77',
      finalBeerStyle: 'Bia Sài Gòn Special',
    };

    render(<EventDetail {...defaultProps} eventData={lockedEvent} />);

    expect(screen.getByText(/KÈO ĐÃ ĐƯỢC CHỐT|GATHERING FINALIZED/i)).toBeInTheDocument();

    const billSplitterBtn = screen.getByRole('button', {
      name: /Chia Tiền & Quét VietQR|Split Bill & VietQR/i,
    });
    expect(billSplitterBtn).toBeInTheDocument();

    // Click Bill Splitter button
    fireEvent.click(billSplitterBtn);
    expect(screen.getByText(/Chia Tiền Sòng Nhậu|Split the Bill/i)).toBeInTheDocument();
  });

  it('copy link và copy summary ghi URL /events/<id>, không dùng ?eventId=', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const lockedEvent: EventData = {
      ...mockActiveEvent,
      status: 'locked',
      finalDateTime: '2026-10-15T19:30',
      finalLocation: 'Quán Ốc Đêm 77',
      finalBeerStyle: 'Bia Sài Gòn Special',
    };
    render(<EventDetail {...defaultProps} eventData={lockedEvent} />);
    const expectedUrl = `${window.location.origin}/events/event_1`;

    fireEvent.click(screen.getByRole('button', { name: /Copy Room Link|Sao Chép Link/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(expectedUrl));

    fireEvent.click(screen.getByRole('button', { name: /Copy Summary|Sao Chép Tóm Tắt/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    const summary = String(writeText.mock.calls[1][0]);
    expect(summary).toContain(expectedUrl);
    expect(summary).not.toContain('eventId=');
  });
});
