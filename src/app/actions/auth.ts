"use server";

import { signOut } from "@/auth";
import { cookies } from "next/headers";
import { redis } from "@/lib/redis";
import { logger } from "@/lib/logger";

export async function handleServerLogout() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (token) {
      try {
        await redis.del(`session:${token}`);
        logger.info("Session token deleted from Redis on logout", {
          location: "actions/auth -> handleServerLogout",
          httpStatus: 200,
        });
      } catch (redisError) {
        logger.error("Failed to delete session token from Redis", redisError, {
          location: "actions/auth -> handleServerLogout",
          suggestionWhatNextTodo:
            "Manually purge orphaned Redis session keys; check Redis connectivity",
        });
      }

      cookieStore.delete("auth_token");
    }

    await signOut({ redirect: false });
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) {
      throw error;
    }
    logger.error("Logout process failed unexpectedly", error, {
      location: "actions/auth -> handleServerLogout",
      httpStatus: 500,
      suggestionWhatNextTodo:
        "Manually invalidate the session in Redis and clear the auth_token cookie",
    });
  }
}
