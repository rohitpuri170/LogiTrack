import { describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useAsync } from './useAsync';

const apiError = (status, message) => Object.assign(new Error('Request failed'), { response: { status, data: { message } } });

describe('useAsync', () => {
  it('returns data on success', async () => {
    const { result } = renderHook(() => useAsync(() => Promise.resolve({ ok: true })));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual({ ok: true });
  });

  it('captures the error message and HTTP status instead of throwing', async () => {
    const { result } = renderHook(() => useAsync(() => Promise.reject(apiError(404, 'Shipment not found'))));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Shipment not found');
    expect(result.current.status).toBe(404);
    expect(result.current.data).toBeNull();
  });

  it('reloads on demand', async () => {
    let calls = 0;
    const { result } = renderHook(() => useAsync(() => Promise.resolve(++calls)));
    await waitFor(() => expect(result.current.data).toBe(1));
    result.current.reload();
    await waitFor(() => expect(result.current.data).toBe(2));
  });
});
