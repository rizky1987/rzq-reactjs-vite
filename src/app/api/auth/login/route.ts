import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { redis } from '@/lib/redis';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { logger } from '@/lib/logger';

export async function POST(request: Request) {
  let userId: string | undefined;

  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      logger.warn('Login attempt with missing credentials', {
        location: 'api/auth/login -> POST',
        httpStatus: 400,
        suggestionWhatNextTodo: 'Ensure client sends both email and password in the request body',
      });
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      logger.warn('Login failed: email not registered', {
        location: 'api/auth/login -> POST',
        httpStatus: 401,
        payload: { email },
        suggestionWhatNextTodo: 'Verify the email is registered; consider rate-limiting failed attempts',
      });
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    userId = user.id;

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      logger.warn('Login failed: wrong password', {
        location: 'api/auth/login -> POST',
        userId,
        httpStatus: 401,
        suggestionWhatNextTodo: 'Monitor failed attempts per user; consider account lockout policy',
      });
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    if (!process.env.JWT_SECRET) {
      logger.warn('JWT_SECRET is not configured', {
        location: 'api/auth/login -> POST',
        suggestionWhatNextTodo: 'Set JWT_SECRET in .env before deploying to production',
      });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role, branchId: user.branchId ?? null },
      process.env.JWT_SECRET || '',
      { expiresIn: '1h' },
    );

    await redis.set(
      `session:${token}`,
      JSON.stringify({ userId: user.id, email: user.email, role: user.role, branchId: user.branchId ?? null }),
      'EX',
      3600,
    );

    logger.info('User logged in successfully', {
      location: 'api/auth/login -> POST',
      userId,
      httpStatus: 200,
    });

    const response = NextResponse.json(
      { message: 'Login successful', user: { name: user.name, email: user.email, role: user.role } },
      { status: 200 },
    );

    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 3600,
      path: '/',
      sameSite: 'strict',
    });

    return response;
  } catch (error) {
    logger.error('Unexpected error during login', error, {
      location: 'api/auth/login -> POST',
      userId,
      httpStatus: 500,
      suggestionWhatNextTodo: 'Check PostgreSQL and Redis availability; review the stack trace',
    });
    return NextResponse.json(
      { error: 'Internal Server Error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 },
    );
  }
}
