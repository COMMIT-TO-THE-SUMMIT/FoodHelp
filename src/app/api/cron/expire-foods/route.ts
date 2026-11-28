import { NextRequest, NextResponse } from "next/server";
import { syncExpiredFoodPosts } from "@/lib/demo/dataService";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    await syncExpiredFoodPosts();
    return NextResponse.json({ success: true, message: "Expired posts synced" });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Cron sync failed",
      },
      { status: 500 }
    );
  }
}
