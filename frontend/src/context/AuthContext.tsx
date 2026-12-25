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

  const refresh = useCallback(async () => {
    try {
      const { user } = await authApi.me();
      setUser(user);
    } catch (e) {
      if (!(e instanceof ApiError) || e.status === 401) setUser(null);
    } finally {
      setStatus('ready');
    }
  }, []);

  useEffect(() => {
    void refresh();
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
    setUser(null);
    qc.clear();
  }, [qc]);

  const value = useMemo(() => ({ user, status, setUser, refresh, logout }), [user, status, refresh, logout]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
