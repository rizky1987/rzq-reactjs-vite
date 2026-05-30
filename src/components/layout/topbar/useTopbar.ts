"use client";

import { useState, useTransition } from 'react';
import { handleServerLogout } from "@/app/actions/auth";
import { broadcastAuthEvent } from "@/lib/authChannel";
import { useRouter } from "next/navigation";
import { clientLogger } from "@/lib/logger.client";

export function useTopbar() {
  const router = useRouter();
  const [showDropdown, setShowDropdown] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleLogout = async () => {
    setShowDropdown(false);

    startTransition(async () => {
      try {
        await handleServerLogout();
        broadcastAuthEvent('AUTH_LOGOUT');
        router.push("/login");
      } catch (error) {
        clientLogger.error('Logout failed on client side', error, {
          location: 'useTopbar -> handleLogout',
          httpStatus: 500,
          suggestionWhatNextTodo: 'Manually clear auth_token cookie and reload the page',
        });
      }
    });
  };

  const toggleDropdown = () => {
    if (!isPending) {
      setShowDropdown((prev) => !prev);
    }
  };

  const closeDropdown = () => {
    setShowDropdown(false);
  };

  return {
    showDropdown,
    isPending,
    handleLogout,
    toggleDropdown,
    closeDropdown,
  };
}
