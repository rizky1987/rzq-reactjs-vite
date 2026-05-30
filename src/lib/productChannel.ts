export const PRODUCT_CHANNEL_NAME = 'rzq-product-sync' as const;

export type ProductSyncEventType =
  | 'PRODUCT_CREATED'
  | 'PRODUCT_UPDATED'
  | 'PRODUCT_DELETED'
  | 'PRODUCT_MUTATED';

export interface ProductSyncMessage {
  type: ProductSyncEventType;
  tabId: string;
  timestamp: number;
}
