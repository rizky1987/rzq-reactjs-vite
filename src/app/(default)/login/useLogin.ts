'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthBroadcast } from '@/hooks/useAuthBroadcast';
import { broadcastAuthEvent, AuthSyncMessage } from '@/lib/authChannel';
import { clientLogger } from '@/lib/logger.client';

export function useLogin(fetcher: typeof fetch = fetch) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const onReceive = useCallback(
    (msg: AuthSyncMessage) => {
      if (msg.type === 'AUTH_LOGIN') {
        clientLogger.info('Another tab logged in — mirroring navigation to /product', {
          location: 'useLogin -> onReceive',
        });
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

      clientLogger.info('Login successful', {
        location: 'useLogin -> handleSubmit',
        httpStatus: res.status,
      });

      broadcast('AUTH_LOGIN');
      router.push('/product');
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected error';
      clientLogger.error('Login failed', err, {
        location: 'useLogin -> handleSubmit',
        httpStatus: 401,
        suggestionWhatNextTodo: 'Check credentials; verify /api/login is reachable',
      });
      setError(message);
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
