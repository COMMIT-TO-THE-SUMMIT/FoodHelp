import { NextResponse } from "next/server";
import { listAvailableFoodPosts } from "@/lib/demo/dataService";

export const runtime = "nodejs";

export async function GET() {
  try {
    const posts = await listAvailableFoodPosts();
    return NextResponse.json({ success: true, posts });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to fetch foods",
      },
      { status: 500 }
    );
  }
}
