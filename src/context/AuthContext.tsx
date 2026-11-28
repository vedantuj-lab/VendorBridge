import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { AuthUser, SystemConfigStatus, UserRole } from '../types/vendorbridge';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  config: SystemConfigStatus | null;
  loadingConfig: boolean;
  login: (email: string, password: string, selectedRole: UserRole) => Promise<AuthUser>;
  demoLogin: (role: UserRole) => Promise<AuthUser>;
  register: (payload: Record<string, unknown>) => Promise<AuthUser>;
  claimAdmin: (payload: Record<string, unknown>) => Promise<AuthUser>;
  logout: () => Promise<void>;
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  refreshConfig: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Keep session bearer token strictly in React memory (never persisted to localStorage/sessionStorage)
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const [config, setConfig] = useState<SystemConfigStatus | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const setSession = useCallback((nextToken: string | null, nextUser: AuthUser | null) => {
    tokenRef.current = nextToken;
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const refreshConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/system/config-status');
      if (res.ok) {
        const data = (await res.json()) as SystemConfigStatus;
        setConfig(data);
      }
    } catch {
      // ignore network startup glitch
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  useEffect(() => {
    void refreshConfig();
  }, [refreshConfig]);

  const apiFetch = useCallback(async <T = unknown>(url: string, options: RequestInit = {}): Promise<T> => {
    const headers = new Headers(options.headers || {});
    if (tokenRef.current) {
      headers.set('Authorization', `Bearer ${tokenRef.current}`);
    }
    if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(url, { ...options, headers });
    const text = await res.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      parsed = { raw: text };
    }
    if (!res.ok) {
      throw new Error(String(parsed.error || `Request failed (${res.status})`));
    }
    return parsed as T;
  }, []);

  const login = useCallback(
    async (email: string, password: string, selectedRole: UserRole) => {
      const data = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, selectedRole }),
      });
      setSession(data.token, data.user);
      return data.user;
    },
    [apiFetch, setSession]
  );

  const demoLogin = useCallback(
    async (role: UserRole) => {
      const data = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/demo-session', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      setSession(data.token, data.user);
      return data.user;
    },
    [apiFetch, setSession]
  );

  const register = useCallback(
    async (payload: Record<string, unknown>) => {
      const data = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSession(data.token, data.user);
      return data.user;
    },
    [apiFetch, setSession]
  );

  const claimAdmin = useCallback(
    async (payload: Record<string, unknown>) => {
      const data = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSession(data.token, data.user);
      await refreshConfig();
      return data.user;
    },
    [apiFetch, refreshConfig, setSession]
  );

  const logout = useCallback(async () => {
    try {
      if (tokenRef.current) {
        await apiFetch('/api/auth/logout', { method: 'POST' });
      }
    } catch {
      // ignore
    } finally {
      setSession(null, null);
    }
  }, [apiFetch, setSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        config,
        loadingConfig,
        login,
        demoLogin,
        register,
        claimAdmin,
        logout,
        apiFetch,
        refreshConfig,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
