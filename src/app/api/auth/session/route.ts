import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { redis } from "@/lib/redis";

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
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sessionRaw = await redis.get(`session:${token}`);
    if (!sessionRaw) {
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    const { userId, email, role, branchId } = JSON.parse(sessionRaw) as SessionData;
    return NextResponse.json({ userId, email, role, branchId });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
