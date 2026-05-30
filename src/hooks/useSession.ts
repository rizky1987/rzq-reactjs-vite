import { useEffect, useState } from 'react';
import { ROLES, UserRole } from '@/lib/constant';
import { clientLogger } from '@/lib/logger.client';

export type SessionData = {
  userId: string;
  email: string;
  role: UserRole;
  branchId: string | null;
};

export function useSession(fetcher: typeof fetch = fetch) {
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetcher('/api/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SessionData | null) => setSession(data))
      .catch((err) => {
        clientLogger.error('Failed to fetch session', err, {
          location: 'useSession -> fetchSession',
          httpStatus: 500,
          suggestionWhatNextTodo: 'Check /api/session endpoint and network connectivity',
        });
        setSession(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const isUser = !loading && session?.role === ROLES.USER;
  const isAdmin = !loading && (session?.role === ROLES.ADMIN || session?.role === ROLES.SUPERADMIN);

  return { session, loading, isUser, isAdmin };
}
