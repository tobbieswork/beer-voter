import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useEventLoader } from '../../src/hooks/useEventLoader';
import { EventData } from '../../src/types';
import { savePinToken, clearPinToken } from '../../src/utils/storage';

const event: EventData = {
  id: 'e1',
  title: 'Kèo A',
  creatorId: 'u1',
  creatorName: 'An',
  status: 'voting',
  createdAt: '2026-10-10T00:00:00Z',
};

const reply = (status: number, body: unknown = {}) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

const setup = (eventId: string | null = 'e1', hasData = false) => {
  const onLoaded = vi.fn();
  const onPinRequired = vi.fn();
  const utils = renderHook(
    (props: { eventId: string | null; hasData: boolean }) =>
      useEventLoader({
        eventId: props.eventId,
        userId: null,
        authToken: null,
        hasData: props.hasData,
        onLoaded,
        onPinRequired,
      }),
    { initialProps: { eventId, hasData } }
  );
  return { ...utils, onLoaded, onPinRequired };
};

describe('useEventLoader (A-2: một bộ tải kèo duy nhất)', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('bắt đầu ở loading rồi sang ready và trả dữ liệu', async () => {
    fetchMock.mockReturnValue(reply(200, event));
    const { result, onLoaded } = setup();
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(onLoaded).toHaveBeenCalledWith(event, null);
  });

  it('404 -> not-found', async () => {
    fetchMock.mockReturnValue(reply(404));
    const { result, onLoaded } = setup();
    await waitFor(() => expect(result.current.status).toBe('not-found'));
    expect(onLoaded).not.toHaveBeenCalled();
  });

  it('lỗi 500 và lỗi mạng -> error', async () => {
    fetchMock.mockReturnValueOnce(reply(500));
    const first = setup();
    await waitFor(() => expect(first.result.current.status).toBe('error'));

    fetchMock.mockReturnValueOnce(Promise.reject(new TypeError('Failed to fetch')));
    const second = setup();
    await waitFor(() => expect(second.result.current.status).toBe('error'));
  });

  it('403 gọi onPinRequired, không sang error', async () => {
    fetchMock.mockReturnValue(reply(403));
    const { result, onPinRequired } = setup();
    await waitFor(() => expect(onPinRequired).toHaveBeenCalledWith('e1'));
    expect(result.current.status).toBe('loading');
  });

  it('reload sau lỗi: về loading rồi ready', async () => {
    fetchMock.mockReturnValueOnce(reply(500));
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('error'));
    fetchMock.mockReturnValueOnce(reply(200, event));
    act(() => result.current.reload());
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('đã có dữ liệu cũ thì tải lại lỗi vẫn giữ ready', async () => {
    fetchMock.mockReturnValueOnce(reply(200, event));
    const { result } = setup('e1', true);
    await waitFor(() => expect(result.current.status).toBe('ready'));
    fetchMock.mockReturnValueOnce(reply(500));
    act(() => result.current.reload());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('đổi sang kèo khác thì quay về loading, bỏ qua phản hồi của kèo cũ', async () => {
    let resolveOld: (r: Response) => void = () => undefined;
    fetchMock.mockReturnValueOnce(new Promise<Response>((r) => (resolveOld = r)));
    const { result, rerender, onLoaded } = setup('e1');
    fetchMock.mockReturnValueOnce(reply(404));
    rerender({ eventId: 'e2', hasData: false });
    await waitFor(() => expect(result.current.status).toBe('not-found'));
    resolveOld(new Response(JSON.stringify(event), { status: 200 }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.status).toBe('not-found');
    expect(onLoaded).not.toHaveBeenCalled();
  });

  it('gửi X-Pin-Token và Authorization khi có', async () => {
    fetchMock.mockReturnValue(reply(200, event));
    savePinToken('e1', 'tok');
    renderHook(() =>
      useEventLoader({
        eventId: 'e1',
        userId: 'u1',
        authToken: 'jwt',
        hasData: false,
        onLoaded: vi.fn(),
        onPinRequired: vi.fn(),
      })
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const init = fetchMock.mock.calls[0][1] as { headers: Record<string, string> };
    expect(init.headers['Authorization']).toBe('Bearer jwt');
    expect(init.headers['X-Pin-Token']).toBe('tok');
    clearPinToken('e1');
  });
});
