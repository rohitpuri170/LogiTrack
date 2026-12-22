import { beforeEach, describe, expect, it, vi } from 'vitest';
import api, { AUTH_EXPIRED_EVENT, tokenStore } from './api';

describe('api client', () => {
  beforeEach(() => { tokenStore.clear(); });

  it('sends the bearer token when signed in', async () => {
    tokenStore.set('abc.def.ghi');
    let seen;
    api.defaults.adapter = async (config) => { seen = config; return { data: {}, status: 200, statusText: 'OK', headers: {}, config }; };
    await api.get('/api/shipments');
    expect(seen.headers.Authorization).toBe('Bearer abc.def.ghi');
  });

  it('sends no Authorization header when signed out', async () => {
    let seen;
    api.defaults.adapter = async (config) => { seen = config; return { data: {}, status: 200, statusText: 'OK', headers: {}, config }; };
    await api.get('/api/track/LT-1');
    expect(seen.headers.Authorization).toBeUndefined();
  });

  it('clears the token and signals expiry on 401', async () => {
    tokenStore.set('expired');
    const listener = vi.fn();
    window.addEventListener(AUTH_EXPIRED_EVENT, listener);
    api.defaults.adapter = async (config) => Promise.reject({ config, response: { status: 401, data: {} } });
    await expect(api.get('/api/shipments')).rejects.toBeTruthy();
    expect(tokenStore.get()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(AUTH_EXPIRED_EVENT, listener);
  });

  it('does not treat a failed login as an expired session', async () => {
    tokenStore.set('still-valid');
    const listener = vi.fn();
    window.addEventListener(AUTH_EXPIRED_EVENT, listener);
    api.defaults.adapter = async (config) => Promise.reject({ config, response: { status: 401, data: { message: 'Invalid email or password' } } });
    await expect(api.post('/api/auth/login', {})).rejects.toBeTruthy();
    expect(tokenStore.get()).toBe('still-valid');
    expect(listener).not.toHaveBeenCalled();
    window.removeEventListener(AUTH_EXPIRED_EVENT, listener);
  });
});
