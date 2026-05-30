import { useCallback, useEffect, useRef, useState } from "react";
import { Product } from "../types/product.type";
import { useProductBroadcast } from "./useProductBroadcast";

export function useProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Debounce timer for burst broadcasts arriving from multiple tabs simultaneously
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/products");
      if (!response.ok) throw new Error("Failed to fetch data from server");
      const data = await response.json();
      setProducts(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, []);

  const { broadcast } = useProductBroadcast(() => {
    // Called only when another tab broadcasts (own messages are filtered by tabId).
    // Debounce: if N tabs mutate within 200 ms, coalesce into one fetch.
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      loadProducts();
    }, 200);
  });

  // Prevent timer leak if the component unmounts while a sync is pending
  useEffect(() => {
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return { products, loading, error, refreshProducts: loadProducts, broadcast };
}
