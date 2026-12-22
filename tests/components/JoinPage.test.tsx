import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../../src/i18n';
import JoinPage from '../../src/components/JoinPage';
import { EventData } from '../../src/types';

const events: EventData[] = [
  {
    id: 'a1b2c3d4-0000-4000-8000-000000000001',
    title: 'Kèo A',
    creatorId: 'u1',
    creatorName: 'An',
    status: 'voting',
    createdAt: '2026-10-10T00:00:00Z',
  },
];

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

const setup = (onSelectEvent = vi.fn()) => {
  render(
    <MemoryRouter>
      <JoinPage events={events} onSelectEvent={onSelectEvent} />
    </MemoryRouter>
  );
  return { onSelectEvent, input: screen.getByRole('textbox', { name: /mã phòng/i }) };
};

describe('JoinPage (/join)', () => {
  it('nhập đúng mã phòng thì mở kèo đó', () => {
    const { onSelectEvent, input } = setup();
    fireEvent.change(input, { target: { value: events[0].id } });
    fireEvent.click(screen.getByRole('button', { name: /vào/i }));
    expect(onSelectEvent).toHaveBeenCalledWith(events[0].id);
  });

  it('nhập đầu mã (từ 4 ký tự) vẫn tìm được kèo', () => {
    const { onSelectEvent, input } = setup();
    fireEvent.change(input, { target: { value: ' a1b2c3d4 ' } });
    fireEvent.click(screen.getByRole('button', { name: /vào/i }));
    expect(onSelectEvent).toHaveBeenCalledWith(events[0].id);
  });

  it('mã không có thì báo lỗi ngay dưới ô nhập, không chuyển trang', () => {
    const { onSelectEvent, input } = setup();
    fireEvent.change(input, { target: { value: 'khong-co-ma-nay' } });
    fireEvent.click(screen.getByRole('button', { name: /vào/i }));
    expect(onSelectEvent).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: /mã phòng/i })).toHaveAccessibleDescription(
      /không tìm thấy/i
    );
  });

  it('để trống thì nhắc nhập mã', () => {
    const { onSelectEvent } = setup();
    fireEvent.click(screen.getByRole('button', { name: /vào/i }));
    expect(onSelectEvent).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: /mã phòng/i })).toHaveAccessibleDescription(
      /nhập mã/i
    );
  });

  it('có link quay về Lounge', () => {
    setup();
    expect(screen.getByRole('link', { name: /lounge/i })).toHaveAttribute('href', '/');
  });
});
