import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { AUTH_EXPIRED_EVENT, tokenStore } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));
  const [sessionExpired, setSessionExpired] = useState(false);

  // Restore the session from the stored token by asking the backend who we are.
  useEffect(() => {
    if (!tokenStore.get()) return undefined;
    let cancelled = false;
    authService.me()
      .then((me) => { if (!cancelled) setUser(me); })
      .catch(() => { tokenStore.clear(); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const onExpired = () => { setUser(null); setSessionExpired(true); };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authService.login(email, password);
    tokenStore.set(res.token);
    setSessionExpired(false);
    const me = { email: res.email, fullName: res.fullName, role: res.role };
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setSessionExpired(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await authService.me();
    setUser(me);
    return me;
  }, []);

  const value = useMemo(
    () => ({ user, loading, sessionExpired, login, logout, refreshUser, isAuthenticated: Boolean(user) }),
    [user, loading, sessionExpired, login, logout, refreshUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export const homePathFor = (role) => (role === 'ROLE_DELIVERY_AGENT' ? '/deliveries' : '/dashboard');
