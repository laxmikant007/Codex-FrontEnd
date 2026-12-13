import type { Conversation, Message, UserPreferences, GrokModel, SearchResult, StreamEvent } from '@/types';
import { authHeaders, handleUnauthorized } from './session';

// In dev, VITE_API_URL is empty — Vite proxies /api -> localhost:8787
// In production, VITE_API_URL is the Worker URL — we append /api ourselves
const _workerUrl = import.meta.env['VITE_API_URL'] as string | undefined;
const BASE = _workerUrl ? `${_workerUrl}/api` : '/api';

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...authHeaders(), ...init?.headers },
  });

  if (!res.ok) {
    handleUnauthorized(res.status);
    let code = 'UNKNOWN_ERROR';
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json() as { error?: { code: string; message: string } };
      if (body.error) {
        code = body.error.code;
        message = body.error.message;
      }
    } catch { /* ignore parse errors */ }
    throw new ApiError(code, message, res.status);
  }

  return res.json() as Promise<T>;
}

interface StreamCallbacks {
  onMeta?: (e: StreamEvent) => void;
  onChunk?: (text: string, accum: string) => void;
  onDone?: (e: StreamEvent) => void;
  onError?: (e: StreamEvent | Error) => void;
}

async function streamRequest(
  path: string,
  body: unknown,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    handleUnauthorized(res.status);
    let code = 'UNKNOWN_ERROR';
    let msg = `HTTP ${res.status}`;
    try {
      const b = await res.json() as { error?: { code: string; message: string } };
      if (b.error) { code = b.error.code; msg = b.error.message; }
    } catch { /* ignore */ }
    throw new ApiError(code, msg, res.status);
  }

  if (!res.body) throw new ApiError('NO_BODY', 'Empty response body', 500);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';

  // Cancel the reader if no data arrives for 30 seconds (prevents infinite hang)
  let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
  const resetInactivity = () => {
    if (inactivityTimer) clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(() => reader.cancel(), 30_000);
  };
  const clearInactivity = () => {
    if (inactivityTimer) { clearTimeout(inactivityTimer); inactivityTimer = null; }
  };

  resetInactivity();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      resetInactivity();
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        try {
          const event = JSON.parse(trimmed.slice(6)) as StreamEvent;
          if (event.type === 'meta') {
            callbacks.onMeta?.(event);
          } else if (event.type === 'chunk' && event.content) {
            accumulated += event.content;
            callbacks.onChunk?.(event.content, accumulated);
          } else if (event.type === 'done') {
            callbacks.onDone?.(event);
          } else if (event.type === 'error') {
            callbacks.onError?.(event);
          }
        } catch { /* skip malformed SSE */ }
      }
    }
  } finally {
    clearInactivity();
    reader.releaseLock();
  }
}

export interface AuthUser {
  id: string;
  email: string | null;
  name: string | null;
  avatar_url: string | null;
}

export const api = {
  auth: {
    me: () => request<{ user: AuthUser }>('/auth/me').then(r => r.user),
    google: (id_token: string) =>
      request<{ token: string; user: AuthUser }>('/auth/google', {
        method: 'POST',
        body: JSON.stringify({ id_token }),
      }),
    emailStart: (email: string) =>
      request<{ ok: true }>('/auth/email/start', { method: 'POST', body: JSON.stringify({ email }) }),
    emailVerify: (email: string, code: string) =>
      request<{ token: string; user: AuthUser }>('/auth/email/verify', {
        method: 'POST',
        body: JSON.stringify({ email, code }),
      }),
  },

  conversations: {
    list: (opts?: { archived?: boolean }) =>
      request<{ conversations: Conversation[] }>(
        `/conversations${opts?.archived ? '?archived=true' : ''}`
      ).then(r => r.conversations),

    create: (data?: { title?: string; model?: string }) =>
      request<{ conversation: Conversation }>('/conversations', {
        method: 'POST',
        body: JSON.stringify(data ?? {}),
      }).then(r => r.conversation),

    get: (id: string) =>
      request<{ conversation: Conversation }>(`/conversations/${id}`)
        .then(r => r.conversation),

    update: (id: string, data: { title?: string; model?: string; archived_at?: string | null }) =>
      request<{ conversation: Conversation }>(`/conversations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }).then(r => r.conversation),

    delete: (id: string) =>
      request<{ success: boolean }>(`/conversations/${id}`, { method: 'DELETE' })
        .then((): void => undefined),

    messages: (id: string, opts?: { limit?: number; before?: string }) => {
      const params = new URLSearchParams();
      if (opts?.limit) params.set('limit', String(opts.limit));
      if (opts?.before) params.set('before', opts.before);
      const qs = params.toString();
      return request<{ messages: Message[]; conversation: Conversation }>(
        `/conversations/${id}/messages${qs ? `?${qs}` : ''}`
      );
    },

    search: (q: string) =>
      request<{ results: SearchResult[] }>(`/search?q=${encodeURIComponent(q)}`)
        .then(r => r.results),
  },

  settings: {
    get: () =>
      request<{ preferences: UserPreferences; models: GrokModel[] }>('/settings'),

    update: (data: Partial<Pick<UserPreferences, 'theme' | 'default_model' | 'temperature' | 'stream_responses'>>) =>
      request<{ preferences: UserPreferences }>('/settings', {
        method: 'PATCH',
        body: JSON.stringify(data),
      }).then(r => r.preferences),
  },

  chat: {
    stream: (
      payload: { conversation_id?: string; message: string; model?: string },
      callbacks: StreamCallbacks,
      signal?: AbortSignal
    ) => streamRequest('/chat', { ...payload, stream: true }, callbacks, signal),

    regenerate: (
      conversation_id: string,
      callbacks: StreamCallbacks,
      signal?: AbortSignal
    ) => streamRequest('/chat/regenerate', { conversation_id }, callbacks, signal),
  },
};
