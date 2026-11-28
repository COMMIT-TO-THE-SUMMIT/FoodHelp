import { NextResponse } from "next/server";
import { resetAllDemoData } from "@/lib/demo/dataService";

export const runtime = "nodejs";

export async function POST() {
  try {
    await resetAllDemoData();
    return NextResponse.json({
      success: true,
      message: "Demo data reset to initial state",
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to reset demo data",
      },
      { status: 500 }
    );
  }
}
