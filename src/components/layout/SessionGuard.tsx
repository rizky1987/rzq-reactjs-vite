'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthBroadcast } from '@/hooks/useAuthBroadcast';
import { AuthSyncMessage } from '@/lib/authChannel';

// How often to poll /api/session in the background.
// 60 s is a reasonable balance: catches expiry promptly without hammering the server.
const POLL_INTERVAL_MS = 60_000;

export default function SessionGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  // Prevents duplicate redirect calls from concurrent poll + broadcast delivery.
  const isRedirectingRef = useRef(false);

  const redirectToLogin = useCallback((reason: 'logout' | 'expired') => {
    if (isRedirectingRef.current) return;
    isRedirectingRef.current = true;
    router.replace(`/login?reason=${reason}`);
  }, [router]);

  // React to events from other tabs: logout or session expiry both force redirect.
  const onReceive = useCallback(
    (msg: AuthSyncMessage) => {
      if (msg.type === 'AUTH_LOGOUT') redirectToLogin('logout');
      else if (msg.type === 'SESSION_EXPIRED') redirectToLogin('expired');
    },
    [redirectToLogin],
  );

  const { broadcast } = useAuthBroadcast(onReceive);

  const checkSession = useCallback(async () => {
    // Skip if redirect is already in flight — avoids queuing redundant fetches.
    if (isRedirectingRef.current) return;
    try {
      const res = await fetch('/api/session', {
        cache: 'no-store', // always bypass cache — we need the real server answer
      });
      if (res.status === 401) {
        // Notify other tabs before redirecting so they all log out together.
        broadcast('SESSION_EXPIRED');
        redirectToLogin('expired');
      }
    } catch {
      // Network error (offline, server restart) — don't aggressively log the user out.
      // The next poll or visibility check will retry.
    }
  }, [broadcast, redirectToLogin]);

  // Background polling: catches session expiry even when the user is idle on the tab.
  useEffect(() => {
    const id = setInterval(checkSession, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [checkSession]);

  // Visibility check: fires immediately when user switches back to this tab.
  // This handles the case where the session expired while the tab was in the background.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkSession();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [checkSession]);

  return <>{children}</>;
}
