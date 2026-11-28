import { NextRequest, NextResponse } from "next/server";
import {
  createFoodPostRecord,
  getDemoUserById,
  listDemoUsers,
} from "@/lib/demo/dataService";
import {
  isDietaryType,
  isStorageType,
  normalizeAllergens,
} from "@/lib/format";
import { geocodeAddress } from "@/lib/geocoding/nominatim";
import { uploadImageToStorage } from "@/lib/supabase/storage";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const food_name = formData.get("food_name")?.toString().trim() || "";
    const rawQuantity =
      formData.get("total_quantity")?.toString().trim() ||
      formData.get("quantity")?.toString().trim() ||
      "";
    const total_quantity = Number.parseInt(rawQuantity, 10);
    const rawDietary = formData.get("dietary_type")?.toString().trim() || "Pure Veg";
    const rawStorage = formData.get("storage_type")?.toString().trim() || "Hot";
    const allergensInput = formData.getAll("allergens");
    const allergens = normalizeAllergens(
      allergensInput.length > 1
        ? allergensInput.map(String)
        : formData.get("allergens")?.toString() ?? ""
    );
    const description = formData.get("description")?.toString().trim() || "";
    const expiry_time = formData.get("expiry_time")?.toString().trim() || "";
    const address = formData.get("address")?.toString().trim() || "";
    const requestedRestaurantId =
      formData.get("restaurantId")?.toString().trim() || "";
    const file = formData.get("food_image") as File | null;

    if (!food_name || !rawQuantity || !expiry_time) {
      return NextResponse.json(
        {
          success: false,
          message: "Food name, total quantity, and expiry time are required",
        },
        { status: 400 }
      );
    }

    if (!Number.isInteger(total_quantity) || total_quantity <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Total quantity must be a positive whole number",
        },
        { status: 400 }
      );
    }

    if (!isDietaryType(rawDietary)) {
      return NextResponse.json(
        { success: false, message: "Invalid dietary_type value" },
        { status: 400 }
      );
    }

    if (!isStorageType(rawStorage)) {
      return NextResponse.json(
        { success: false, message: "Invalid storage_type value" },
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

    let latitude = Number.isFinite(restaurant.latitude)
      ? restaurant.latitude
      : 22.5726;
    let longitude = Number.isFinite(restaurant.longitude)
      ? restaurant.longitude
      : 88.4345;
    const pickupAddress = address || restaurant.address;

    if (address) {
      const geo = await geocodeAddress(address);
      if (
        geo &&
        Number.isFinite(geo.latitude) &&
        Number.isFinite(geo.longitude)
      ) {
        latitude = geo.latitude;
        longitude = geo.longitude;
      }
    }

    const post = await createFoodPostRecord({
      restaurant_id: restaurant.id,
      food_name,
      total_quantity,
      remaining_quantity: total_quantity,
      dietary_type: rawDietary,
      storage_type: rawStorage,
      allergens,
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
