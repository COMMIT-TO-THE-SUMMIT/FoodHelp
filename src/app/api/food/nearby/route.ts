import { NextRequest, NextResponse } from "next/server";
import {
  getDemoUserById,
  listDemoUsers,
  listNearbyFoodPosts,
} from "@/lib/demo/dataService";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const radiusParam = req.nextUrl.searchParams.get("radius_km");
    const radiusKm = Math.max(1, parseFloat(radiusParam || "5") || 5);
    const ngoId = req.nextUrl.searchParams.get("ngoId");
    const latParam = req.nextUrl.searchParams.get("lat");
    const lngParam = req.nextUrl.searchParams.get("lng");

    let lat = latParam ? parseFloat(latParam) : NaN;
    let lng = lngParam ? parseFloat(lngParam) : NaN;

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      let ngo = ngoId ? await getDemoUserById(ngoId) : null;
      if (!ngo || ngo.role !== "ngo") {
        const users = await listDemoUsers();
        ngo = users.find((u) => u.role === "ngo") ?? null;
      }
      if (!ngo) {
        return NextResponse.json(
          { success: false, message: "No demo NGO location found" },
          { status: 400 }
        );
      }
      lat = ngo.latitude;
      lng = ngo.longitude;
    }

    const foods = await listNearbyFoodPosts(lat, lng, radiusKm);
    return NextResponse.json({ success: true, foods });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : "Failed to fetch nearby foods",
      },
      { status: 500 }
    );
  }
}
