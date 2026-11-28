import { NextRequest, NextResponse } from "next/server";
import {
  deleteFoodPostRecord,
  getFoodPostById,
  updateFoodPostRecord,
} from "@/lib/demo/dataService";
import { geocodeAddress } from "@/lib/geocoding/nominatim";
import {
  deleteImageFromStorage,
  uploadImageToStorage,
} from "@/lib/supabase/storage";

export const runtime = "nodejs";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await getFoodPostById(id);

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Food post not found" },
        { status: 404 }
      );
    }

    if (existing.status !== "available") {
      return NextResponse.json(
        {
          success: false,
          message: "Only available food posts can be edited",
        },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const food_name = formData.get("food_name")?.toString().trim();
    const quantity = formData.get("quantity")?.toString().trim();
    const description = formData.get("description")?.toString().trim();
    const expiry_time = formData.get("expiry_time")?.toString().trim();
    const address = formData.get("address")?.toString().trim();
    const file = formData.get("food_image") as File | null;

    const updates: Record<string, unknown> = {};
    if (food_name) updates.food_name = food_name;
    if (quantity) updates.quantity = quantity;
    if (description !== undefined) updates.description = description || null;
    if (expiry_time) {
      if (Number.isNaN(Date.parse(expiry_time))) {
        return NextResponse.json(
          { success: false, message: "Invalid expiry_time format" },
          { status: 400 }
        );
      }
      updates.expiry_time = new Date(expiry_time).toISOString();
    }

    if (address && address !== existing.address) {
      updates.address = address;
      const geo = await geocodeAddress(address);
      if (geo) {
        updates.latitude = geo.latitude;
        updates.longitude = geo.longitude;
      }
    }

    if (file && file.size > 0) {
      const uploaded = await uploadImageToStorage(
        file,
        "food-images",
        existing.restaurant_id
      );
      if (existing.image_path) {
        await deleteImageFromStorage("food-images", existing.image_path);
      }
      updates.image_url = uploaded.url;
      updates.image_path = uploaded.path;
    }

    const food = await updateFoodPostRecord(id, updates);
    return NextResponse.json({
      success: true,
      message: "Food updated successfully",
      food,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to update food",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await getFoodPostById(id);

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Food post not found" },
        { status: 404 }
      );
    }

    await deleteFoodPostRecord(id);
    return NextResponse.json({
      success: true,
      message: "Food post deleted",
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to delete food",
      },
      { status: 500 }
    );
  }
}
