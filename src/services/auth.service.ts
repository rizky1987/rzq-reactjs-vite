import type { Cache } from '@/lib/redis';

// ─── Domain types ─────────────────────────────────────────────────────────────

export type SessionData = {
  userId: string;
  email: string;
  role: string;
  branchId: string | null;
};

type AuthUser = {
  id: string;
  email: string;
  name: string;
  password: string;
  role: string;
  branchId: string | null;
};

// ─── Dependency types (injected, easy to mock in tests) ───────────────────────

export type LoginDeps = {
  /** Looks up a user by email — inject `(email) => prisma.user.findUnique(...)` in prod */
  findUser: (email: string) => Promise<AuthUser | null>;
  /** Redis-compatible cache — inject a real Redis client or an in-memory mock */
  cache: Cache;
  /** Password comparison — inject `bcrypt.compare` or a test stub */
  compareHash: (plain: string, hash: string) => Promise<boolean>;
  /** JWT signing — inject `jwt.sign` or a test stub */
  signToken: (payload: object, secret: string, options: { expiresIn: string }) => string;
};

// ─── Typed errors ─────────────────────────────────────────────────────────────

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid email or password');
    this.name = 'InvalidCredentialsError';
  }
}

export class SessionUnavailableError extends Error {
  constructor() {
    super('Session service unavailable. Please try again later.');
    this.name = 'SessionUnavailableError';
  }
}

// ─── Service functions ────────────────────────────────────────────────────────

export type LoginResult = {
  token: string;
  user: { name: string; email: string; role: string };
};

/**
 * Authenticates a user and stores their session in the cache.
 *
 * @throws {InvalidCredentialsError} when email or password is wrong
 * @throws {SessionUnavailableError} when the cache is unreachable
 */
export async function loginUser(
  email: string,
  password: string,
  jwtSecret: string,
  deps: LoginDeps,
): Promise<LoginResult> {
  const user = await deps.findUser(email);
  if (!user) throw new InvalidCredentialsError();

  const isValid = await deps.compareHash(password, user.password);
  if (!isValid) throw new InvalidCredentialsError();

  const sessionData: SessionData = {
    userId: user.id,
    email: user.email,
    role: user.role,
    branchId: user.branchId,
  };

  const token = deps.signToken(
    { userId: user.id, email: user.email, role: user.role, branchId: user.branchId },
    jwtSecret,
    { expiresIn: '1h' },
  );

  try {
    await deps.cache.set(`session:${token}`, JSON.stringify(sessionData), 'EX', 3600);
  } catch {
    throw new SessionUnavailableError();
  }

  return { token, user: { name: user.name, email: user.email, role: user.role } };
}

/**
 * Retrieves session data from the cache for a given token.
 * Returns null when the token is missing or the session has expired.
 */
export async function getSessionByToken(
  token: string | null,
  deps: { cache: Pick<Cache, 'get'> },
): Promise<SessionData | null> {
  if (!token) return null;
  const raw = await deps.cache.get(`session:${token}`);
  if (!raw) return null;
  return JSON.parse(raw) as SessionData;
}
