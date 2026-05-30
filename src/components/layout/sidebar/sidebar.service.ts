import { cookies } from "next/headers";
import { redis } from "@/lib/redis";
import { UserRole } from "@/lib/constant";
import { ALL_MENUS } from "./sidebar.menus";
import { logger } from "@/lib/logger";

export function filterMenusByRole(role: UserRole) {
  try {
    return ALL_MENUS.filter((menu) => {
      if (!menu.roles) return true;
      return menu.roles.some((menuRole) => menuRole === role);
    });
  } catch (error) {
    logger.error("Failed to filter menus by role", error, {
      location: "sidebar.service -> filterMenusByRole",
      payload: { role },
      suggestionWhatNextTodo: "Check ALL_MENUS definition and role values in constant.ts",
    });
    return [];
  }
}

export async function getCurrentUserRole(): Promise<UserRole> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) return "ANONIM";

    try {
      const cachedSession = await redis.get(`session:${token}`);
      if (!cachedSession) {
        logger.warn("Session not found in Redis or already expired", {
          location: "sidebar.service -> getCurrentUserRole",
          httpStatus: 401,
          payload: { tokenSnippet: token.substring(0, 10) + "..." },
          suggestionWhatNextTodo: "Clear auth_token cookie and redirect user to /login",
        });
        return "ANONIM";
      }

      const sessionData = JSON.parse(cachedSession);

      if (sessionData && typeof sessionData.role === "string") {
        return sessionData.role as UserRole;
      }
    } catch (redisError) {
      logger.error("Redis connection error while retrieving session token", redisError, {
        location: "sidebar.service -> getCurrentUserRole",
        httpStatus: 500,
        suggestionWhatNextTodo: "Check Redis connection and verify session key format (session:<token>)",
      });
    }
  } catch (cookieError) {
    logger.error("Failed to read cookie store on server", cookieError, {
      location: "sidebar.service -> getCurrentUserRole",
      httpStatus: 500,
      suggestionWhatNextTodo: "Ensure cookies() is called within a valid Next.js request context",
    });
  }

  return "ANONIM";
}
