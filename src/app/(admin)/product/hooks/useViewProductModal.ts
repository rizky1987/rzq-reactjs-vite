import { useState } from 'react';
import { Product } from "@/app/(admin)/product/types/product.type";
import { clientLogger } from '@/lib/logger.client';

interface UseProductModalParams {
  product: Product | null;
  onClose: () => void;
  onSuccess: (message: string, alertType: "success" | "danger" | "warning") => void;
}

export const useViewProductModal = ({ product, onClose, onSuccess: onModalClose }: UseProductModalParams) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleDelete = async () => {
    if (!product) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/products?id=${product.id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to delete product from server");
      }

      setIsLoading(false);
      onClose();

      if (typeof onModalClose === "function") {
        onModalClose("Product Deleted Successfully!", "success");
      }
    } catch (error) {
      setIsLoading(false);
      const errorMessage = error instanceof Error ? error.message : "Something went wrong!";

      clientLogger.error("Failed to delete product", error, {
        location: "useViewProductModal -> handleDelete",
        httpStatus: 500,
        payload: { productId: product.id, productName: product.name },
        suggestionWhatNextTodo: 'Check /api/products DELETE endpoint; verify product ID and foreign key constraints',
      });

      if (typeof onModalClose === "function") {
        onModalClose(errorMessage, "danger");
      }
    }
  };

  return {
    isLoading,
    handleDelete,
  };
};
