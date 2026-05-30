import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { redis } from '@/lib/redis';
import { logger } from '@/lib/logger';
import jwt from 'jsonwebtoken';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;

    if (!token) {
      logger.warn('Access denied: auth_token cookie not found', {
        location: 'api/protected -> GET',
        httpStatus: 401,
        suggestionWhatNextTodo: 'Redirect user to /login; ensure auth_token is set on login',
      });
      return NextResponse.json({ error: 'Access denied. Token not found.' }, { status: 401 });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string; email: string };

    const isTokenActive = await redis.get(`token:${token}`);
    if (!isTokenActive) {
      logger.warn('Session expired: token marked as inactive in Redis', {
        location: 'api/protected -> GET',
        userId: decoded.userId,
        httpStatus: 401,
        suggestionWhatNextTodo: 'Clear auth_token cookie and redirect user to /login',
      });
      return NextResponse.json({ error: 'Your session has expired. Invalid token.' }, { status: 401 });
    }

    return NextResponse.json(
      {
        message: 'Access granted. Confidential data loaded successfully.',
        secretData: [
          { id: 1, project: 'Project Alpha Rocket', budget: '$2,000,000' },
          { id: 2, project: 'Project Beta Cyber', budget: '$1,500,000' },
        ],
        user: decoded,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError || error instanceof jwt.JsonWebTokenError) {
      logger.warn('Unauthorized: expired or malformed JWT token', {
        location: 'api/protected -> GET',
        httpStatus: 401,
        suggestionWhatNextTodo: 'Clear auth_token cookie and redirect user to /login',
      });
      return NextResponse.json({ error: 'Token has expired or is invalid.' }, { status: 401 });
    }

    logger.error('Internal server error during token verification', error, {
      location: 'api/protected -> GET',
      httpStatus: 500,
      suggestionWhatNextTodo: 'Check JWT_SECRET env var and Redis connectivity',
    });
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
