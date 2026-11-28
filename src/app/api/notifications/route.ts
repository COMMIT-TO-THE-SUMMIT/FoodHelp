import { NextRequest, NextResponse } from "next/server";
import { listNotificationsForUser } from "@/lib/demo/dataService";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (!userId) {
      return NextResponse.json({ success: true, notifications: [] });
    }

    const notifications = await listNotificationsForUser(userId);
    return NextResponse.json({ success: true, notifications });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : "Failed to load notifications",
      },
      { status: 500 }
    );
  }
}
