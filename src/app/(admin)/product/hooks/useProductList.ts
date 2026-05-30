import { useCallback, useEffect, useRef, useState } from "react";
import { Product } from "../types/product.type";
import { useProductBroadcast } from "./useProductBroadcast";
import { clientLogger } from "@/lib/logger.client";

export function useProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/products");
      if (!response.ok) throw new Error("Failed to fetch data from server");
      const data = await response.json();
      setProducts(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An error occurred";
      clientLogger.error("Failed to fetch product list", err, {
        location: "useProductList -> loadProducts",
        httpStatus: 500,
        suggestionWhatNextTodo: "Check /api/products endpoint and network connectivity",
      });
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const { broadcast } = useProductBroadcast(() => {
    // Debounce: coalesce burst broadcasts from multiple tabs into one fetch.
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      loadProducts();
    }, 200);
  });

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
