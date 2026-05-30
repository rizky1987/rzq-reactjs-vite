import { useCallback, useEffect, useRef } from 'react';
import {
  PRODUCT_CHANNEL_NAME,
  ProductSyncEventType,
  ProductSyncMessage,
} from '@/lib/productChannel';
import { getTabId } from '@/lib/tabId';

export function useProductBroadcast(onReceive: (msg: ProductSyncMessage) => void) {
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Mirror the latest onReceive into a ref so the channel's onmessage handler
  // always calls the current callback without needing to re-subscribe.
  const onReceiveRef = useRef(onReceive);
  useEffect(() => {
    onReceiveRef.current = onReceive;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;

    const channel = new BroadcastChannel(PRODUCT_CHANNEL_NAME);
    channelRef.current = channel;

    channel.onmessage = (e: MessageEvent<ProductSyncMessage>) => {
      // getTabId() returns the shared tab ID — same across all hooks in this tab.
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
  }, []);

  const broadcast = useCallback((type: ProductSyncEventType) => {
    const ch = channelRef.current;
    if (!ch) return;
    ch.postMessage({
      type,
      tabId: getTabId(),
      timestamp: Date.now(),
    } satisfies ProductSyncMessage);
  }, []);

  return { broadcast };
}
