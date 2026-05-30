import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { redis } from "@/lib/redis";
import { logger } from "@/lib/logger";

type SessionData = {
  userId: string;
  email: string;
  role: string;
  branchId: string | null;
};

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      logger.warn("Unauthorized: auth_token cookie is missing", {
        location: "api/auth/session -> GET",
        httpStatus: 401,
        suggestionWhatNextTodo: "Redirect user to /login",
      });
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sessionRaw = await redis.get(`session:${token}`);
    if (!sessionRaw) {
      logger.warn("Session not found or expired in Redis", {
        location: "api/auth/session -> GET",
        httpStatus: 401,
        suggestionWhatNextTodo: "Clear auth_token cookie and redirect user to /login",
      });
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    const { userId, email, role, branchId } = JSON.parse(sessionRaw) as SessionData;
    return NextResponse.json({ userId, email, role, branchId });
  } catch (error) {
    logger.error("Failed to retrieve session from Redis", error, {
      location: "api/auth/session -> GET",
      httpStatus: 500,
      suggestionWhatNextTodo: "Check Redis connection and verify session key format (session:<token>)",
    });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
