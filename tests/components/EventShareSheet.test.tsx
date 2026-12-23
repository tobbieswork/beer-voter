import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import i18n from '../../src/i18n';
import { renderWithProviders as render } from '../test-utils';
import EventShareSheet from '../../src/components/EventShareSheet';

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

afterEach(() => {
  vi.restoreAllMocks();
});

function Where() {
  const loc = useLocation();
  return <p data-testid="where">{loc.pathname + loc.search}</p>;
}

const setup = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/events/:id"
          element={
            <>
              <EventShareSheet eventId="abc-123" eventTitle="Kèo A" />
              <Where />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );

describe('EventShareSheet (chia sẻ một lần sau khi tạo kèo)', () => {
  it('không có ?created=1 thì không hiện', () => {
    setup('/events/abc-123');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('?created=1 mở bảng chia sẻ với link và mã QR', async () => {
    setup('/events/abc-123?created=1');
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent(`${window.location.origin}/events/abc-123`);
    expect(await screen.findByRole('img', { name: /mã qr/i })).toBeInTheDocument();
  });

  it('Sao chép link ghi đúng đường dẫn kèo vào clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    setup('/events/abc-123?created=1');
    fireEvent.click(screen.getByRole('button', { name: /sao chép link/i }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/events/abc-123`)
    );
  });

  it('Đóng thì bỏ ?created=1 khỏi địa chỉ và ẩn bảng', () => {
    setup('/events/abc-123?created=1');
    fireEvent.click(screen.getByRole('button', { name: /vào kèo/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/events\/abc-123$/);
  });
});
