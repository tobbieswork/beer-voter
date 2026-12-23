import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import i18n from '../../src/i18n';
import CreateEvent, { CREATE_DRAFT_KEY } from '../../src/components/CreateEvent';
import { User } from '../../src/types';

const user: User = {
  id: 'u1',
  nickname: 'An',
  realName: 'An Nguyen',
  username: 'an',
  name: 'An',
  token: 'tok-abc',
};

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const renderPage = (over: Partial<React.ComponentProps<typeof CreateEvent>> = {}) => {
  const props = { currentUser: user, onCancel: vi.fn(), onCreateSuccess: vi.fn(), ...over };
  render(<CreateEvent {...props} />);
  return props;
};

const titleInput = () => screen.getByRole('textbox', { name: /tên buổi tiệc/i });

describe('CreateEvent (trang /new)', () => {
  it('là trang, không phải hộp thoại', () => {
    renderPage();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /tạo tiệc mới/i })).toBeInTheDocument();
  });

  it('lưu bản nháp vào sessionStorage và khôi phục khi tải lại', () => {
    const first = render(
      <CreateEvent currentUser={user} onCancel={vi.fn()} onCreateSuccess={vi.fn()} />
    );
    fireEvent.change(titleInput(), { target: { value: 'Tất niên' } });
    expect(JSON.parse(sessionStorage.getItem(CREATE_DRAFT_KEY) ?? '{}')).toMatchObject({
      title: 'Tất niên',
    });
    first.unmount();

    renderPage();
    expect(titleInput()).toHaveValue('Tất niên');
  });

  it('không lưu mã PIN vào bản nháp', () => {
    renderPage();
    fireEvent.change(titleInput(), { target: { value: 'Kèo kín' } });
    expect(sessionStorage.getItem(CREATE_DRAFT_KEY) ?? '').not.toMatch(/pin/i);
  });

  it('Hủy khi form còn trống thì thoát luôn, không hỏi', () => {
    const { onCancel } = renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^hủy$/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('Hủy khi đã nhập dở thì hỏi "Bỏ bản nháp?"; ở lại thì giữ nguyên', () => {
    const { onCancel } = renderPage();
    fireEvent.change(titleInput(), { target: { value: 'Dở dang' } });
    fireEvent.click(screen.getByRole('button', { name: /^hủy$/i }));
    const dialog = screen.getByRole('alertdialog', { name: /bỏ bản nháp/i });
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /tiếp tục soạn/i }));
    expect(dialog).not.toBeInTheDocument();
    expect(titleInput()).toHaveValue('Dở dang');
  });

  it('xác nhận bỏ bản nháp thì xoá nháp và thoát', () => {
    const { onCancel } = renderPage();
    fireEvent.change(titleInput(), { target: { value: 'Dở dang' } });
    fireEvent.click(screen.getByRole('button', { name: /^hủy$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^bỏ bản nháp$/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(CREATE_DRAFT_KEY)).toBeNull();
  });

  it('gửi token trong header, không gửi creator* trong body, rồi xoá nháp', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ id: 'ev-new' }), { status: 201 }));
    const { onCreateSuccess } = renderPage();

    fireEvent.change(titleInput(), { target: { value: 'Kèo mới' } });
    fireEvent.change(screen.getByLabelText(/thời gian diễn ra tiệc/i, { selector: 'input' }), {
      target: { value: '2026-12-31T19:00' },
    });
    fireEvent.change(screen.getByPlaceholderText(/bia hơi bờ sông/i), {
      target: { value: 'Quán A' },
    });
    fireEvent.change(screen.getByPlaceholderText(/bia hơi hà nội mát lạnh/i), {
      target: { value: 'Bia hơi' },
    });
    fireEvent.click(screen.getByRole('button', { name: /tạo tiệc & chia sẻ/i }));

    await waitFor(() => expect(onCreateSuccess).toHaveBeenCalledWith('ev-new'));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/events');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok-abc');
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body.title).toBe('Kèo mới');
    expect(Object.keys(body).filter((k) => k.startsWith('creator'))).toEqual([]);
    expect(sessionStorage.getItem(CREATE_DRAFT_KEY)).toBeNull();
  });
  it('thiếu tên kèo: báo lỗi trong trang (role alert), không gọi server', () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderPage();
    fireEvent.submit(titleInput().closest('form') as HTMLFormElement);
    expect(screen.getByRole('alert')).toHaveTextContent(/nhập tên kèo/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('server lỗi: báo lỗi trong trang và cho bấm lại', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 500 }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderPage();
    fireEvent.change(titleInput(), { target: { value: 'Kèo' } });
    fireEvent.change(screen.getByLabelText(/thời gian diễn ra tiệc/i, { selector: 'input' }), {
      target: { value: '2026-12-31T19:00' },
    });
    fireEvent.change(screen.getByPlaceholderText(/bia hơi bờ sông/i), { target: { value: 'A' } });
    fireEvent.change(screen.getByPlaceholderText(/bia hơi hà nội mát lạnh/i), {
      target: { value: 'B' },
    });
    fireEvent.click(screen.getByRole('button', { name: /tạo tiệc & chia sẻ/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/không thể tạo kèo/i);
    expect(screen.getByRole('button', { name: /tạo tiệc & chia sẻ/i })).toBeEnabled();
  });

  it('mất mạng: nút tạo bị tắt và có gợi ý', () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    try {
      renderPage();
      expect(screen.getByRole('button', { name: /tạo tiệc & chia sẻ/i })).toBeDisabled();
      expect(screen.getByRole('status')).toHaveTextContent(/mất kết nối/i);
    } finally {
      Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    }
  });
});

describe('CreateEvent: offline (tech-spec §3)', () => {
  const setOnline = (value: boolean) => {
    Object.defineProperty(navigator, 'onLine', { value, configurable: true });
    window.dispatchEvent(new Event(value ? 'online' : 'offline'));
  };
  afterEach(() => act(() => setOnline(true)));

  it('mất mạng: nút tạo bị khoá và có dòng gợi ý', () => {
    renderPage();
    const submit = screen.getByRole('button', { name: /tạo tiệc & chia sẻ/i });
    expect(submit).toBeEnabled();
    act(() => setOnline(false));
    expect(screen.getByRole('button', { name: /tạo tiệc & chia sẻ/i })).toBeDisabled();
    expect(
      screen.getByText('Đang mất kết nối. Hãy kết nối lại rồi bấm tạo kèo.')
    ).toBeInTheDocument();
  });
});
