import { NextRequest, NextResponse } from "next/server";
import { listFoodPostsByRestaurant } from "@/lib/demo/dataService";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ restaurantId: string }> }
) {
  try {
    const { restaurantId } = await context.params;
    const data = await listFoodPostsByRestaurant(restaurantId);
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
          err instanceof Error ? err.message : "Failed to fetch food posts",
      },
      { status: 500 }
    );
  }
}
