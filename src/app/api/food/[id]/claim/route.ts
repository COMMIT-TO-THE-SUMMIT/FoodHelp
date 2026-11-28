import { NextRequest, NextResponse } from "next/server";
import {
  claimFoodPostAtomic,
  createNotifications,
  getDemoUserById,
  listDemoUsers,
} from "@/lib/demo/dataService";
import {
  foodClaimedNgoTemplate,
  foodClaimedOwnerTemplate,
} from "@/lib/notifications/templates";

export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const requestedNgoId =
      body?.ngoId || req.nextUrl.searchParams.get("ngoId") || "";

    let ngo = requestedNgoId ? await getDemoUserById(requestedNgoId) : null;
    if (!ngo || ngo.role !== "ngo") {
      const users = await listDemoUsers();
      ngo = users.find((u) => u.role === "ngo") ?? null;
    }

    if (!ngo) {
      return NextResponse.json(
        { success: false, message: "No demo NGO profile found" },
        { status: 400 }
      );
    }

    const updated = await claimFoodPostAtomic(id, ngo.id);
    if (!updated) {
      return NextResponse.json(
        {
          success: false,
          message: "Food post is no longer available or has expired",
        },
        { status: 409 }
      );
    }

    const restaurant = await getDemoUserById(updated.restaurant_id);
    if (restaurant) {
      await createNotifications([
        {
          user_id: restaurant.id,
          food_post_id: updated.id,
          type: "food_claimed",
          title: "Your food donation was claimed",
          message: `"${updated.food_name}" was claimed by ${ngo.name}.`,
          email_subject: "Your food donation was claimed",
          email_preview_html: foodClaimedOwnerTemplate({
            food: updated,
            ngo,
            restaurant,
          }),
          is_read: false,
        },
        {
          user_id: ngo.id,
          food_post_id: updated.id,
          type: "food_claimed",
          title: "Food claimed successfully",
          message: `You claimed "${updated.food_name}" from ${restaurant.name}. Ready for collection.`,
          email_subject: "Food Claimed Successfully",
          email_preview_html: foodClaimedNgoTemplate({
            food: updated,
            restaurant,
          }),
          is_read: false,
        },
      ]);
    }

    return NextResponse.json({ success: true, post: updated });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to claim food",
      },
      { status: 500 }
    );
  }
}
