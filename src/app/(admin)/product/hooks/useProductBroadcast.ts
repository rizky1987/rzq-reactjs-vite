import { useCallback, useEffect, useRef } from 'react';
import {
  PRODUCT_CHANNEL_NAME,
  ProductSyncEventType,
  ProductSyncMessage,
} from '@/lib/productChannel';

export function useProductBroadcast(onReceive: (msg: ProductSyncMessage) => void) {
  // Stable unique ID for this browser tab — never changes
  const tabId = useRef(crypto.randomUUID());
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Mirror the latest onReceive into a ref so the channel's onmessage handler
  // always calls the current callback without needing to re-subscribe.
  // This is the standard pattern to avoid stale closures on BroadcastChannel.
  const onReceiveRef = useRef(onReceive);
  useEffect(() => {
    onReceiveRef.current = onReceive;
  });

  useEffect(() => {
    // BroadcastChannel is browser-only — skip during SSR
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;

    const channel = new BroadcastChannel(PRODUCT_CHANNEL_NAME);
    channelRef.current = channel;

    channel.onmessage = (e: MessageEvent<ProductSyncMessage>) => {
      // Ignore own messages — primary guard against infinite loops
      if (!e.data || e.data.tabId === tabId.current) return;
      onReceiveRef.current(e.data);
    };

    // Ignore malformed messages — never throw inside a message handler
    channel.onmessageerror = () => {};

    return () => {
      // Null handlers before close to drop any messages in the browser's
      // internal queue that arrive during the cleanup window
      channel.onmessage = null;
      channel.onmessageerror = null;
      channel.close();
      channelRef.current = null;
    };
  }, []); // Channel lifetime === hook lifetime, no deps needed

  const broadcast = useCallback((type: ProductSyncEventType) => {
    const ch = channelRef.current;
    if (!ch) return;
    const msg: ProductSyncMessage = {
      type,
      tabId: tabId.current,
      timestamp: Date.now(),
    };
    ch.postMessage(msg);
  }, []);

  return { broadcast };
}
