import { NextRequest, NextResponse } from "next/server";
import {
  createFoodPostRecord,
  getDemoUserById,
  listDemoUsers,
} from "@/lib/demo/dataService";
import { geocodeAddress } from "@/lib/geocoding/nominatim";
import { uploadImageToStorage } from "@/lib/supabase/storage";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const food_name = formData.get("food_name")?.toString().trim() || "";
    const quantity =
      formData.get("quantity")?.toString().trim() || "Not specified";
    const description = formData.get("description")?.toString().trim() || "";
    const expiry_time = formData.get("expiry_time")?.toString().trim() || "";
    const address = formData.get("address")?.toString().trim() || "";
    const requestedRestaurantId =
      formData.get("restaurantId")?.toString().trim() || "";
    const file = formData.get("food_image") as File | null;

    if (!food_name || !quantity || !expiry_time) {
      return NextResponse.json(
        {
          success: false,
          message: "Food name, quantity, and expiry time are required",
        },
        { status: 400 }
      );
    }

    if (Number.isNaN(Date.parse(expiry_time))) {
      return NextResponse.json(
        { success: false, message: "Invalid expiry_time format" },
        { status: 400 }
      );
    }

    if (new Date(expiry_time).getTime() <= Date.now()) {
      return NextResponse.json(
        { success: false, message: "Expiry time must be in the future" },
        { status: 400 }
      );
    }

    if (!file || file.size === 0) {
      return NextResponse.json(
        { success: false, message: "Food image is required" },
        { status: 400 }
      );
    }

    let restaurant = requestedRestaurantId
      ? await getDemoUserById(requestedRestaurantId)
      : null;

    if (!restaurant || restaurant.role !== "restaurant") {
      const users = await listDemoUsers();
      restaurant = users.find((u) => u.role === "restaurant") ?? null;
    }

    if (!restaurant) {
      return NextResponse.json(
        { success: false, message: "No demo restaurant profile available" },
        { status: 400 }
      );
    }

    const uploaded = await uploadImageToStorage(
      file,
      "food-images",
      restaurant.id
    );

    let latitude = restaurant.latitude;
    let longitude = restaurant.longitude;
    const pickupAddress = address || restaurant.address;

    if (address) {
      const geo = await geocodeAddress(address);
      if (geo) {
        latitude = geo.latitude;
        longitude = geo.longitude;
      }
    }

    const post = await createFoodPostRecord({
      restaurant_id: restaurant.id,
      food_name,
      quantity,
      description: description || null,
      expiry_time: new Date(expiry_time).toISOString(),
      address: pickupAddress,
      latitude,
      longitude,
      status: "available",
      claimed_by: null,
      image_url: uploaded.url,
      image_path: uploaded.path,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Food post created successfully",
        post,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : "Failed to create food post",
      },
      { status: 500 }
    );
  }
}
