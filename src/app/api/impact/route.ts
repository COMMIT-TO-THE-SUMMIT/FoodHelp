import { NextRequest, NextResponse } from "next/server";
import { getImpactReport } from "@/lib/demo/dataService";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    const report = await getImpactReport(userId);
    return NextResponse.json({
      success: true,
      ...report,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : "Failed to compute impact report",
      },
      { status: 500 }
    );
  }
}
