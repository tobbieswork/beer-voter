import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useEventList } from '../../src/hooks/useEventList';
import { EventData } from '../../src/types';

const list: EventData[] = [
  {
    id: 'e1',
    title: 'Kèo A',
    creatorId: 'u1',
    creatorName: 'An',
    status: 'voting',
    createdAt: '2026-10-10T00:00:00Z',
  },
];
const reply = (status: number, body: unknown = []) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

describe('useEventList (Lounge / Kèo Của Tôi)', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  const setup = (active = true, hasData = false) => {
    const onLoaded = vi.fn();
    const utils = renderHook(() => useEventList({ active, userId: null, hasData, onLoaded }));
    return { ...utils, onLoaded };
  };

  it('loading -> ready và trả danh sách', async () => {
    fetchMock.mockReturnValue(reply(200, list));
    const { result, onLoaded } = setup();
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(onLoaded).toHaveBeenCalledWith(list);
  });

  it('lỗi server hoặc mạng -> error, reload tải lại được', async () => {
    fetchMock.mockReturnValueOnce(reply(500));
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('error'));
    fetchMock.mockReturnValueOnce(reply(200, list));
    act(() => result.current.reload());
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('lỗi mạng -> error', async () => {
    fetchMock.mockReturnValueOnce(Promise.reject(new TypeError('Failed to fetch')));
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('đã có danh sách cũ thì lỗi tải lại vẫn giữ ready', async () => {
    fetchMock.mockReturnValueOnce(reply(500));
    const { result } = setup(true, true);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('không tải khi đang ở trang kèo (active = false)', () => {
    setup(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
