import { NextRequest, NextResponse } from "next/server";
import {
  getDemoUserById,
  listClaimedFoodPostsByNgo,
  listDemoUsers,
} from "@/lib/demo/dataService";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const requestedNgoId = req.nextUrl.searchParams.get("ngoId");
    let ngo = requestedNgoId ? await getDemoUserById(requestedNgoId) : null;

    if (!ngo || ngo.role !== "ngo") {
      const users = await listDemoUsers();
      ngo = users.find((u) => u.role === "ngo") ?? null;
    }

    if (!ngo) {
      return NextResponse.json({ success: true, count: 0, data: [] });
    }

    const data = await listClaimedFoodPostsByNgo(ngo.id);
    return NextResponse.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : "Failed to fetch claimed foods",
      },
      { status: 500 }
    );
  }
}
