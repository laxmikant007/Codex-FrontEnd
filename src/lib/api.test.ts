import { describe, it, expect, beforeEach, vi } from 'vitest';
import { api } from './api';
import { setToken, getToken } from './session';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('api auth', () => {
  it('attaches an Authorization header when a token is stored', async () => {
    setToken('tok-123');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ conversations: [] }), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await api.conversations.list();

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer tok-123');
  });

  it('clears the stored token on a 401', async () => {
    setToken('tok-xyz');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { code: 'UNAUTHENTICATED', message: 'nope' } }), { status: 401 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.conversations.list()).rejects.toBeTruthy();
    expect(getToken()).toBeNull();
  });
});
