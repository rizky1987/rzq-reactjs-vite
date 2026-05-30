import { useCallback, useEffect, useRef } from 'react';
import { AUTH_CHANNEL_NAME, AuthSyncEventType, AuthSyncMessage } from '@/lib/authChannel';
import { getTabId } from '@/lib/tabId';

export function useAuthBroadcast(onReceive: (msg: AuthSyncMessage) => void) {
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Mirror the latest onReceive into a ref so the channel's onmessage handler
  // always calls the current callback without needing to re-subscribe.
  const onReceiveRef = useRef(onReceive);
  useEffect(() => {
    onReceiveRef.current = onReceive;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;

    const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    channelRef.current = channel;

    channel.onmessage = (e: MessageEvent<AuthSyncMessage>) => {
      // getTabId() returns the shared tab ID — same value across all hooks in this tab.
      // This prevents SessionGuard from reacting to logout events it triggered itself.
      if (!e.data || e.data.tabId === getTabId()) return;
      onReceiveRef.current(e.data);
    };

    channel.onmessageerror = () => {};

    return () => {
      channel.onmessage = null;
      channel.onmessageerror = null;
      channel.close();
      channelRef.current = null;
    };
  }, []); // Channel lifetime === hook lifetime

  const broadcast = useCallback((type: AuthSyncEventType) => {
    const ch = channelRef.current;
    if (!ch) return;
    ch.postMessage({
      type,
      tabId: getTabId(),
      timestamp: Date.now(),
    } satisfies AuthSyncMessage);
  }, []);

  return { broadcast };
}
