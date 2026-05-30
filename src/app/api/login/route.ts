import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { redis } from '@/lib/redis';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import {
  loginUser,
  InvalidCredentialsError,
  SessionUnavailableError,
} from '@/services/auth.service';
import { logger } from '@/lib/logger';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      logger.warn('Login attempt with missing credentials', {
        location: 'api/login -> POST',
        httpStatus: 400,
        suggestionWhatNextTodo: 'Ensure client sends both email and password in the request body',
      });
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const jwtSecret = process.env.JWT_SECRET || 'fallback_secret_local_temp';
    if (!process.env.JWT_SECRET) {
      logger.warn('JWT_SECRET is not configured — using fallback', {
        location: 'api/login -> POST',
        suggestionWhatNextTodo: 'Set JWT_SECRET in .env before deploying to production',
      });
    }

    const result = await loginUser(email, password, jwtSecret, {
      findUser: (e) =>
        prisma.user.findUnique({ where: { email: e } }) as Promise<{
          id: string;
          email: string;
          name: string;
          password: string;
          role: string;
          branchId: string | null;
        } | null>,
      cache: redis,
      compareHash: (plain, hash) => bcrypt.compare(plain, hash),
      signToken: (payload, secret, options) =>
        jwt.sign(payload, secret, options as SignOptions) as string,
    });

    logger.info('User logged in successfully', {
      location: 'api/login -> POST',
      httpStatus: 200,
    });

    const response = NextResponse.json(
      { message: 'Login successful', user: result.user },
      { status: 200 },
    );

    response.cookies.set('auth_token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 3600,
      path: '/',
      sameSite: 'strict',
    });

    return response;
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      logger.warn('Login failed: invalid credentials', {
        location: 'api/login -> POST',
        httpStatus: 401,
        suggestionWhatNextTodo: 'Check email and password; consider rate-limiting login attempts',
      });
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    if (error instanceof SessionUnavailableError) {
      logger.error('Login failed: session store unavailable', error, {
        location: 'api/login -> POST',
        httpStatus: 503,
        suggestionWhatNextTodo: 'Check Redis connection and availability; retry after recovery',
      });
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    logger.error('Unexpected error during login', error, {
      location: 'api/login -> POST',
      httpStatus: 500,
      suggestionWhatNextTodo: 'Check PostgreSQL and Redis availability; review the stack trace',
    });
    return NextResponse.json(
      { error: 'Internal Server Error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 },
    );
  }
}
