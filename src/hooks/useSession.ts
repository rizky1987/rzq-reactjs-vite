import { useEffect, useState } from 'react';

export type SessionData = {
  userId: string;
  email: string;
  role: 'SUPERADMIN' | 'ADMIN' | 'USER' | string;
  branchId: string | null;
};

export function useSession(fetcher: typeof fetch = fetch) {
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetcher('/api/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SessionData | null) => setSession(data))
      .catch(() => setSession(null))
      .finally(() => setLoading(false));
  }, []);

  const isUser = !loading && session?.role === 'USER';
  const isAdmin = !loading && (session?.role === 'ADMIN' || session?.role === 'SUPERADMIN');

  return { session, loading, isUser, isAdmin };
}
