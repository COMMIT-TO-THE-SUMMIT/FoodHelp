import { NextRequest, NextResponse } from "next/server";
import {
  collectFoodPortionAtomic,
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
    const body = (await req.json().catch(() => ({}))) as {
      ngoId?: string;
      claimId?: string;
      collectedQuantity?: number | string;
      quantity?: number | string;
    };
    const requestedNgoId =
      body?.ngoId || req.nextUrl.searchParams.get("ngoId") || "";
    const claimId =
      body?.claimId || req.nextUrl.searchParams.get("claimId") || undefined;

    const rawQty = body?.collectedQuantity ?? body?.quantity;
    const collectedQuantity = Number.parseInt(String(rawQty ?? ""), 10);

    if (!Number.isInteger(collectedQuantity) || collectedQuantity <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "collectedQuantity must be a positive whole number",
        },
        { status: 400 }
      );
    }

    const post = await getFoodPostById(id);
    if (!post) {
      return NextResponse.json(
        { success: false, message: "Food post not found" },
        { status: 404 }
      );
    }

    let ngo = requestedNgoId ? await getDemoUserById(requestedNgoId) : null;
    if (!ngo || ngo.role !== "ngo") {
      if (post.claimed_by) {
        ngo = await getDemoUserById(post.claimed_by);
      }
      if (!ngo || ngo.role !== "ngo") {
        const users = await listDemoUsers();
        ngo = users.find((u) => u.role === "ngo") ?? null;
      }
    }

    const result = await collectFoodPortionAtomic({
      foodPostId: id,
      claimId,
      ngoId: ngo?.id,
      collectedQuantity,
    });

    if (result.status === "invalid_quantity") {
      return NextResponse.json(
        {
          success: false,
          message: `Collected quantity cannot exceed remaining available meals (${result.remainingQuantity})`,
        },
        { status: 409 }
      );
    }

    if (result.status === "unavailable") {
      return NextResponse.json(
        {
          success: false,
          message:
            "This pickup claim is no longer active, or the food post has already been collected or expired",
        },
        { status: 409 }
      );
    }

    const { post: updated, claim } = result;
    const collectingNgo = (await getDemoUserById(claim.ngo_id)) ?? ngo;
    const restaurant = await getDemoUserById(updated.restaurant_id);

    if (restaurant && collectingNgo) {
      await createNotifications([
        {
          user_id: restaurant.id,
          food_post_id: updated.id,
          type: "food_collected",
          title: "Food portion collected",
          message: `${collectingNgo.name} collected ${claim.claimed_quantity} of ${updated.total_quantity} meals of "${updated.food_name}" (${updated.remaining_quantity} remaining).`,
          email_subject: "Your food donation has been collected",
          email_preview_html: foodCollectedOwnerTemplate({
            food: updated,
            ngo: collectingNgo,
            claimedQuantity: claim.claimed_quantity,
          }),
          is_read: false,
        },
        {
          user_id: collectingNgo.id,
          food_post_id: updated.id,
          type: "food_collected",
          title: "Food collected successfully",
          message: `You collected ${claim.claimed_quantity} of ${updated.total_quantity} meals of "${updated.food_name}" from ${restaurant.name}.`,
          email_subject: "Food collected successfully",
          email_preview_html: foodCollectedNgoTemplate({
            food: updated,
            restaurant,
            claimedQuantity: claim.claimed_quantity,
          }),
          is_read: false,
        },
      ]);
    }

    return NextResponse.json({
      success: true,
      message: "Food marked as collected",
      post: updated,
      claim,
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
