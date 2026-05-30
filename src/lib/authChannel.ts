import { getTabId } from './tabId';

export const AUTH_CHANNEL_NAME = 'rzq-auth-sync' as const;

export type AuthSyncEventType = 'AUTH_LOGOUT' | 'AUTH_LOGIN' | 'SESSION_EXPIRED';

export interface AuthSyncMessage {
  type: AuthSyncEventType;
  tabId: string;
  timestamp: number;
}

// Fire-and-forget broadcast for callers that only need to send (e.g. logout action).
// Creates a temporary channel, posts, then closes immediately — no persistent listener.
export function broadcastAuthEvent(type: AuthSyncEventType): void {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
  const ch = new BroadcastChannel(AUTH_CHANNEL_NAME);
  ch.postMessage({
    type,
    tabId: getTabId(),
    timestamp: Date.now(),
  } satisfies AuthSyncMessage);
  ch.close();
}
