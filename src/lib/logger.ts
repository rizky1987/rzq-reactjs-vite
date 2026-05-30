// SERVER-ONLY — do not import from client components. Use @/lib/logger.client instead.
import { randomUUID } from 'crypto';

export type LogContext = {
  location: string;
  userId?: string | null;
  payload?: unknown;
  traceId?: string;
  httpStatus?: number;
  suggestionWhatNextTodo?: string;
};

const isDev = process.env.NODE_ENV !== 'production';

// Walks up 4 frames: captureCallSite → buildEntry → logger.X → actual caller
function captureCallSite(): string {
  const frame = (new Error().stack ?? '').split('\n')[4] ?? '';
  const match =
    frame.match(/\(([^)]+):(\d+):\d+\)/) ??
    frame.match(/at\s+([^(\s]+):(\d+):\d+/);
  if (!match) return 'unknown';
  const fullPath = match[1].replace(/\\/g, '/');
  const lineNum = match[2];
  const srcIdx = fullPath.indexOf('/src/');
  return srcIdx !== -1
    ? `${fullPath.slice(srcIdx + 1)}:${lineNum}`
    : `${fullPath}:${lineNum}`;
}

function buildEntry(
  level: 'ERROR' | 'WARN' | 'INFO',
  message: string,
  error: unknown | null,
  context: LogContext,
) {
  return {
    level,
    time: new Date().toISOString(),
    traceId: context.traceId ?? randomUUID(),
    userId: context.userId ?? null,
    location: context.location,
    callSite: captureCallSite(),
    httpStatus: context.httpStatus ?? null,
    errorMessage:
      error instanceof Error ? error.message : error != null ? String(error) : null,
    suggestionWhatNextTodo: context.suggestionWhatNextTodo ?? null,
    payload: context.payload ?? null,
    ...(error instanceof Error && { stack: error.stack }),
    message,
  };
}

type LogEntry = ReturnType<typeof buildEntry>;

function write(level: 'ERROR' | 'WARN' | 'INFO', entry: LogEntry): void {
  if (isDev) {
    const color =
      level === 'ERROR' ? '\x1b[31m' : level === 'WARN' ? '\x1b[33m' : '\x1b[36m';
    const reset = '\x1b[0m';
    const lines = [
      `${color}[${level}]${reset} ${entry.time} [${entry.location}] ${entry.message}`,
      `  callSite : ${entry.callSite}`,
      `  traceId  : ${entry.traceId}`,
      entry.userId                 ? `  userId   : ${entry.userId}` : null,
      entry.httpStatus             ? `  status   : ${entry.httpStatus}` : null,
      entry.errorMessage           ? `  error    : ${entry.errorMessage}` : null,
      entry.suggestionWhatNextTodo ? `  suggest  : ${entry.suggestionWhatNextTodo}` : null,
      entry.stack                  ? `  stack    :\n${entry.stack}` : null,
    ].filter(Boolean).join('\n');

    if (level === 'ERROR') console.error(lines);
    else if (level === 'WARN') console.warn(lines);
    else console.info(lines);
  } else {
    // Newline-delimited JSON — compatible with Datadog, Loki, CloudWatch, etc.
    process.stdout.write(JSON.stringify(entry) + '\n');
  }
}

export const logger = {
  error(message: string, error: unknown, context: LogContext): void {
    write('ERROR', buildEntry('ERROR', message, error, context));
  },

  warn(message: string, context: LogContext): void {
    write('WARN', buildEntry('WARN', message, null, context));
  },

  info(message: string, context: LogContext): void {
    write('INFO', buildEntry('INFO', message, null, context));
  },
};
