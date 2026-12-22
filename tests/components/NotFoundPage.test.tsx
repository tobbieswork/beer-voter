import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import i18n from '../../src/i18n';
import NotFoundPage from '../../src/components/NotFoundPage';

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

describe('NotFoundPage', () => {
  it('nói rõ không có trang này và đưa người dùng về Lounge', () => {
    render(
      <MemoryRouter initialEntries={['/khong/co']}>
        <Routes>
          <Route path="/" element={<Where />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /không tìm thấy trang/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /về lounge/i }));
    expect(screen.getByTestId('where')).toHaveTextContent('/');
  });
});
