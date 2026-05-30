'use client';

import type { LogContext } from './logger';

function traceId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// Walks up 4 frames: captureCallSite → buildEntry → clientLogger.X → actual caller
function captureCallSite(): string {
  const frame = (new Error().stack ?? '').split('\n')[4] ?? '';

  // webpack-internal:///src/app/.../file.ts:42:10
  const wpMatch = frame.match(/webpack-internal:\/\/\/(\S+):(\d+):\d+/);
  if (wpMatch) return `${wpMatch[1].split('?')[0]}:${wpMatch[2]}`;

  // Standard Node / V8 format: (path/to/file.ts:42:10) or at path/to/file.ts:42:10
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
    traceId: context.traceId ?? traceId(),
    userId: context.userId ?? null,
    location: context.location,
    callSite: captureCallSite(),
    httpStatus: context.httpStatus ?? null,
    errorMessage:
      error instanceof Error ? error.message : error != null ? String(error) : null,
    suggestionWhatNextTodo: context.suggestionWhatNextTodo ?? null,
    payload: context.payload ?? null,
    message,
  };
}

export const clientLogger = {
  error(message: string, error: unknown, context: LogContext): void {
    console.error('[pino-client]', buildEntry('ERROR', message, error, context));
  },

  warn(message: string, context: LogContext): void {
    console.warn('[pino-client]', buildEntry('WARN', message, null, context));
  },

  info(message: string, context: LogContext): void {
    console.info('[pino-client]', buildEntry('INFO', message, null, context));
  },
};
