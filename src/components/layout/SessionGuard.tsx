'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthBroadcast } from '@/hooks/useAuthBroadcast';
import { AuthSyncMessage } from '@/lib/authChannel';
import { clientLogger } from '@/lib/logger.client';
import { SessionContext, SessionData } from '@/contexts/SessionContext';

// How often to poll /api/session in the background.
const POLL_INTERVAL_MS = 60_000;

export default function SessionGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isRedirectingRef = useRef(false);

  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);

  const redirectToLogin = useCallback((reason: 'logout' | 'expired') => {
    if (isRedirectingRef.current) return;
    isRedirectingRef.current = true;
    router.replace(`/login?reason=${reason}`);
  }, [router]);

  const onReceive = useCallback(
    (msg: AuthSyncMessage) => {
      if (msg.type === 'AUTH_LOGOUT') {
        clientLogger.info('Logged out from another tab — redirecting', {
          location: 'SessionGuard -> onReceive',
          suggestionWhatNextTodo: 'User must re-authenticate',
        });
        redirectToLogin('logout');
      } else if (msg.type === 'SESSION_EXPIRED') {
        clientLogger.warn('Session expired broadcast received — redirecting', {
          location: 'SessionGuard -> onReceive',
          suggestionWhatNextTodo: 'User must re-authenticate',
        });
        redirectToLogin('expired');
      }
    },
    [redirectToLogin],
  );

  const { broadcast } = useAuthBroadcast(onReceive);

  // Used by the 60s poll and visibilitychange — checks for 401 and keeps
  // session data in sync without triggering a loading state.
  const checkSession = useCallback(async () => {
    if (isRedirectingRef.current) return;
    try {
      const res = await fetch('/api/session', { cache: 'no-store' });
      if (res.status === 401) {
        clientLogger.warn('Session poll returned 401 — session expired', {
          location: 'SessionGuard -> checkSession',
          httpStatus: 401,
          suggestionWhatNextTodo: 'User must re-authenticate; session will be cleared',
        });
        broadcast('SESSION_EXPIRED');
        redirectToLogin('expired');
        return;
      }
      if (res.ok) {
        const data: SessionData = await res.json();
        setSession(data);
      }
    } catch (error) {
      clientLogger.error('Session poll failed — network or server error', error, {
        location: 'SessionGuard -> checkSession',
        suggestionWhatNextTodo: 'Check network connectivity; session will be re-checked on next poll',
      });
    }
  }, [broadcast, redirectToLogin]);

  // Initial fetch — runs once on mount to hydrate the context.
  // Keeps children from needing their own /api/session call.
  useEffect(() => {
    let active = true;
    fetch('/api/session', { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then((data: SessionData | null) => {
        if (!active) return;
        setSession(data);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Background polling: catches session expiry even when the user is idle.
  useEffect(() => {
    const id = setInterval(checkSession, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [checkSession]);

  // Visibility check: fires when the user switches back to this tab.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') checkSession();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [checkSession]);

  return (
    <SessionContext.Provider value={{ session, loading }}>
      {children}
    </SessionContext.Provider>
  );
}
