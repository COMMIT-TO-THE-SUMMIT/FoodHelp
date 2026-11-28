import { NextRequest, NextResponse } from "next/server";
import {
  collectFoodPostAtomic,
  createNotifications,
  getDemoUserById,
  getFoodPostById,
  listDemoUsers,
} from "@/lib/demo/dataService";
import {
  foodCollectedNgoTemplate,
  foodCollectedOwnerTemplate,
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

    const post = await getFoodPostById(id);
    if (!post) {
      return NextResponse.json(
        { success: false, message: "Food post not found" },
        { status: 404 }
      );
    }

    let ngo =
      (requestedNgoId ? await getDemoUserById(requestedNgoId) : null) ||
      (post.claimed_by ? await getDemoUserById(post.claimed_by) : null);

    if (!ngo || ngo.role !== "ngo") {
      const users = await listDemoUsers();
      ngo = users.find((u) => u.role === "ngo") ?? null;
    }

    const updated = await collectFoodPostAtomic(id);
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Food post is not in claimed state" },
        { status: 409 }
      );
    }

    const restaurant = await getDemoUserById(updated.restaurant_id);
    if (restaurant && ngo) {
      await createNotifications([
        {
          user_id: restaurant.id,
          food_post_id: updated.id,
          type: "food_collected",
          title: "Your food donation has been collected",
          message: `"${updated.food_name}" was collected by ${ngo.name}.`,
          email_subject: "Your food donation has been collected",
          email_preview_html: foodCollectedOwnerTemplate({
            food: updated,
            ngo,
          }),
          is_read: false,
        },
        {
          user_id: ngo.id,
          food_post_id: updated.id,
          type: "food_collected",
          title: "Food collected successfully",
          message: `You collected "${updated.food_name}" from ${restaurant.name}.`,
          email_subject: "Food collected successfully",
          email_preview_html: foodCollectedNgoTemplate({
            food: updated,
            restaurant,
          }),
          is_read: false,
        },
      ]);
    }

    return NextResponse.json({
      success: true,
      message: "Food marked as collected",
      post: updated,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : "Failed to mark food collected",
      },
      { status: 500 }
    );
  }
}
