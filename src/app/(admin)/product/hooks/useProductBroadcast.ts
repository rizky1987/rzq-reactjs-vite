import { useCallback, useEffect, useRef } from 'react';
import {
  PRODUCT_CHANNEL_NAME,
  ProductSyncEventType,
  ProductSyncMessage,
} from '@/lib/productChannel';
import { getTabId } from '@/lib/tabId';
import { clientLogger } from '@/lib/logger.client';

export function useProductBroadcast(onReceive: (msg: ProductSyncMessage) => void) {
  const channelRef = useRef<BroadcastChannel | null>(null);

  const onReceiveRef = useRef(onReceive);
  useEffect(() => {
    onReceiveRef.current = onReceive;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;

    const channel = new BroadcastChannel(PRODUCT_CHANNEL_NAME);
    channelRef.current = channel;

    channel.onmessage = (e: MessageEvent<ProductSyncMessage>) => {
      if (!e.data || e.data.tabId === getTabId()) return;
      onReceiveRef.current(e.data);
    };

    channel.onmessageerror = (e) => {
      clientLogger.error('Product BroadcastChannel received malformed message', e, {
        location: 'useProductBroadcast -> onmessageerror',
        suggestionWhatNextTodo: 'Check that all tabs are running the same app version',
      });
    };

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
