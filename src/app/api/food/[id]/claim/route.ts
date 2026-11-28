import { NextRequest, NextResponse } from "next/server";
import {
  claimFoodIntentAtomic,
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
    const body = (await req.json().catch(() => ({}))) as {
      ngoId?: string;
    };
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

    const result = await claimFoodIntentAtomic(id, ngo.id);
    if (result.status === "duplicate") {
      return NextResponse.json(
        {
          success: false,
          message: "You already have a pending pickup claim for this food post",
        },
        { status: 409 }
      );
    }

    if (result.status === "unavailable") {
      return NextResponse.json(
        {
          success: false,
          message: "Food post is no longer available or has expired",
        },
        { status: 409 }
      );
    }

    const { post, claim } = result;
    const restaurant = await getDemoUserById(post.restaurant_id);
    if (restaurant) {
      await createNotifications([
        {
          user_id: restaurant.id,
          food_post_id: post.id,
          type: "food_claimed",
          title: "NGO claimed pickup",
          message: `${ngo.name} claimed pickup for "${post.food_name}" (${post.remaining_quantity} of ${post.total_quantity} meals available).`,
          email_subject: "NGO Pickup Scheduled",
          email_preview_html: foodClaimedOwnerTemplate({
            food: post,
            ngo,
            restaurant,
          }),
          is_read: false,
        },
        {
          user_id: ngo.id,
          food_post_id: post.id,
          type: "food_claimed",
          title: "Pickup claimed",
          message: `You claimed pickup for "${post.food_name}" from ${restaurant.name}. Mark collected on your dashboard after pickup.`,
          email_subject: "Pickup Claimed",
          email_preview_html: foodClaimedNgoTemplate({
            food: post,
            restaurant,
          }),
          is_read: false,
        },
      ]);
    }

    return NextResponse.json({ success: true, post, claim });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to claim pickup",
      },
      { status: 500 }
    );
  }
}
