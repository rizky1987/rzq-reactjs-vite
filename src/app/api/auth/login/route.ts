import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { redis } from '@/lib/redis';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const secret = process.env.JWT_SECRET || 'fallback_secret_local_temp';

    if (!process.env.JWT_SECRET) {
      console.warn("⚠️ Warning: JWT_SECRET is not configured in .env file!");
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role, branchId: user.branchId ?? null },
      secret,
      { expiresIn: '1h' }
    );

    const sessionData = {
      userId: user.id,
      email: user.email,
      role: user.role,
      branchId: user.branchId ?? null,
    };

    await redis.set(`session:${token}`, JSON.stringify(sessionData), 'EX', 3600);

    const response = NextResponse.json(
      { message: 'Login successful', user: { name: user.name, email: user.email, role: user.role } },
      { status: 200 }
    );

    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 3600,
      path: '/',
      sameSite: 'strict'
    });

    return response;
  } catch (error) {
 
    return NextResponse.json(
      { error: 'Internal Server Error', details: error instanceof Error ? error.message : 'Unknown error' }, 
      { status: 500 }
    );
  }
}