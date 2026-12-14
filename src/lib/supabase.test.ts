import { describe, expect, it, vi } from 'vitest';
vi.mock('@supabase/supabase-js', () => ({ createClient: vi.fn(() => ({})) }));
import { accountError, fetchWithTimeout, isNetworkAuthError } from './supabase';

describe('supabase auth resilience', () => {
  it('aborts hung requests after the configured timeout without AbortSignal.any', async () => {
    vi.useFakeTimers();
    try {
      const fetcher = vi.fn((_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason ?? new Error('aborted')));
        }),
      );
      const pending = fetchWithTimeout('https://example.supabase.co/auth/v1/token', undefined, 50, fetcher);
      const assertion = expect(pending).rejects.toMatchObject({ name: 'TimeoutError' });
      await vi.advanceTimersByTimeAsync(50);
      await assertion;
    } finally {
      vi.useRealTimers();
    }
  });

  it('forwards caller abort signals cleanly', async () => {
    const upstream = new AbortController();
    const fetcher = vi.fn((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason ?? new Error('aborted')));
      }),
    );
    const pending = fetchWithTimeout('https://example.supabase.co/auth/v1/user', { signal: upstream.signal }, 5000, fetcher);
    upstream.abort(new DOMException('cancelado', 'AbortError'));
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('classifies Supabase AuthRetryableFetchError and DNS/timeout failures as connection errors', () => {
    const retryable = Object.assign(new Error('Failed to fetch'), { name: 'AuthRetryableFetchError', status: 0 });
    const timeout = new DOMException('Tempo limite excedido.', 'TimeoutError');
    expect(isNetworkAuthError(retryable)).toBe(true);
    expect(isNetworkAuthError(timeout)).toBe(true);
    expect(isNetworkAuthError(new TypeError('Failed to fetch'))).toBe(true);
    expect(accountError(retryable)).toContain('Não foi possível conectar ao servidor de login');
    expect(accountError(timeout)).toContain('Não foi possível conectar ao servidor de login');
    expect(accountError({ code: 'invalid_credentials' })).toBe('E-mail ou senha incorretos.');
  });
});
