'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthBroadcast } from '@/hooks/useAuthBroadcast';
import { broadcastAuthEvent, AuthSyncMessage } from '@/lib/authChannel';

export function useLogin(fetcher: typeof fetch = fetch) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // When another tab logs in, mirror the navigation here.
  const onReceive = useCallback(
    (msg: AuthSyncMessage) => {
      if (msg.type === 'AUTH_LOGIN') {
        router.push('/product');
      }
    },
    [router],
  );

  const { broadcast } = useAuthBroadcast(onReceive);

  const handleSubmit = async (e: { preventDefault(): void }) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetcher('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong during login');
      }

      broadcast('AUTH_LOGIN');
      router.push('/product');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setLoading(false);
    }
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    error,
    loading,
    handleSubmit,
  };
}
