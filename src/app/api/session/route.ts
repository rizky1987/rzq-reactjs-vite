import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { redis } from '@/lib/redis';
import { getSessionByToken } from '@/services/auth.service';

export async function GET() {
  try {
    const token = (await cookies()).get('auth_token')?.value ?? null;
    const session = await getSessionByToken(token, { cache: redis });

    if (!session) {
      return NextResponse.json(
        { error: token ? 'Session expired' : 'Unauthorized' },
        { status: 401 },
      );
    }

    return NextResponse.json(session);
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
