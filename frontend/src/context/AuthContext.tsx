import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { io, type Socket } from 'socket.io-client';
import { authApi, postApi } from '../api/endpoints';
import { ApiError } from '../api/client';
import { bindLiveEvents, REALTIME_MODE, startPolling } from '../realtime/live';
import type { SessionUser } from '../types';

interface AuthState {
  user: SessionUser | null;
  status: 'loading' | 'ready';
  setUser: (u: SessionUser | null) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');
  const qc = useQueryClient();
  const socketRef = useRef<Socket | null>(null);
  // Switching account (log in as someone else, or the session ends) must not leave the previous
  // person's feed, profile or inbox in the cache: any change of who is signed in starts clean.
  const idRef = useRef<string | null>(null);
  const setSessionUser = useCallback(
    (u: SessionUser | null) => {
      const id = u?.id ?? null;
      if (idRef.current !== null && idRef.current !== id) qc.clear();
      idRef.current = id;
      // unchanged session (e.g. re-checked on tab focus): keep the same object, no app-wide re-render
      setUser((prev) => (prev && u && JSON.stringify(prev) === JSON.stringify(u) ? prev : u));
    },
    [qc],
  );

  const refresh = useCallback(async () => {
    try {
      const { user } = await authApi.me();
      setSessionUser(user);
    } catch (e) {
      if (!(e instanceof ApiError) || e.status === 401) setSessionUser(null);
    } finally {
      setStatus('ready');
    }
  }, [setSessionUser]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Signed in as someone else in another tab? Coming back to this tab picks up who is signed in now.
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [refresh]);

  // Real-time: new mail / notifications refresh the relevant queries.
  useEffect(() => {
    if (!user) return;
    // serverless hosting (Vercel): no sockets — poll for the same updates instead
    if (REALTIME_MODE === 'poll') return startPolling(qc, user.id, () => postApi.feed());
    const socket = io({ path: '/socket.io', withCredentials: true, transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    bindLiveEvents(socket, qc, user.id);
    socket.on('mail:new', () => {
      void qc.invalidateQueries({ queryKey: ['mail'] });
    });
    socket.on('notification:new', () => {
      void qc.invalidateQueries({ queryKey: ['notifications'] });
      void qc.invalidateQueries({ queryKey: ['session'] });
    });
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?.id, qc]); // eslint-disable-line react-hooks/exhaustive-deps

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => undefined);
    setSessionUser(null);
    qc.clear();
  }, [qc, setSessionUser]);

  const value = useMemo(() => ({ user, status, setUser: setSessionUser, refresh, logout }), [user, status, setSessionUser, refresh, logout]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
