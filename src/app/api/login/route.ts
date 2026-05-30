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

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const jwtSecret = process.env.JWT_SECRET || 'fallback_secret_local_temp';
    if (!process.env.JWT_SECRET) {
      console.warn('⚠️ Warning: JWT_SECRET is not configured in .env file!');
    }

    const result = await loginUser(email, password, jwtSecret, {
      findUser: (email) => prisma.user.findUnique({ where: { email } }) as Promise<{
        id: string; email: string; name: string; password: string; role: string; branchId: string | null;
      } | null>,
      cache: redis,
      compareHash: (plain, hash) => bcrypt.compare(plain, hash),
      signToken: (payload, secret, options) => jwt.sign(payload, secret, options as SignOptions) as string,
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
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    if (error instanceof SessionUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: 'Internal Server Error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 },
    );
  }
}
