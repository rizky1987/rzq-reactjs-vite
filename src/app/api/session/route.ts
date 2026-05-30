import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { redis } from '@/lib/redis';
import { getSessionByToken } from '@/services/auth.service';
import { logger } from '@/lib/logger';

export async function GET() {
  try {
    const token = (await cookies()).get('auth_token')?.value ?? null;
    const session = await getSessionByToken(token, { cache: redis });

    if (!session) {
      logger.warn(token ? 'Session expired' : 'Unauthorized: missing auth_token cookie', {
        location: 'api/session -> GET',
        httpStatus: 401,
        suggestionWhatNextTodo: 'Redirect user to /login and clear the auth_token cookie',
      });
      return NextResponse.json(
        { error: token ? 'Session expired' : 'Unauthorized' },
        { status: 401 },
      );
    }

    return NextResponse.json(session);
  } catch (error) {
    logger.error('Failed to resolve session from Redis', error, {
      location: 'api/session -> GET',
      httpStatus: 500,
      suggestionWhatNextTodo: 'Check Redis connection and verify session key format (session:<token>)',
    });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
