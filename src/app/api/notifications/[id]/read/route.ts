import { NextRequest, NextResponse } from "next/server";
import { markNotificationRead } from "@/lib/demo/dataService";

export const runtime = "nodejs";

export async function PATCH(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await markNotificationRead(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : "Failed to mark notification read",
      },
      { status: 500 }
    );
  }
}
