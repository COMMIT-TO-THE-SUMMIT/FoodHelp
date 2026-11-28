import { NextRequest, NextResponse } from "next/server";
import {
  getDemoUserById,
  listDemoUsers,
  updateDemoUser,
} from "@/lib/demo/dataService";
import { geocodeAddress } from "@/lib/geocoding/nominatim";
import {
  deleteImageFromStorage,
  uploadImageToStorage,
} from "@/lib/supabase/storage";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    if (userId) {
      const user = await getDemoUserById(userId);
      if (!user) {
        return NextResponse.json(
          { success: false, message: "Demo user not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, user });
    }

    const users = await listDemoUsers();
    return NextResponse.json({ success: true, user: users[0] ?? null });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to load profile",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const formData = await req.formData();
    const userId = String(formData.get("userId") || "");
    if (!userId) {
      return NextResponse.json(
        { success: false, message: "userId is required in Demo Mode" },
        { status: 400 }
      );
    }

    const existing = await getDemoUserById(userId);
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Demo user not found" },
        { status: 404 }
      );
    }

    const name = formData.get("name")?.toString().trim();
    const address = formData.get("address")?.toString().trim();
    const contactInfo = formData.get("contactInfo")?.toString().trim();
    const avatarFile = formData.get("avatar") as File | null;

    if (contactInfo && !/^\d{10}$/.test(contactInfo)) {
      return NextResponse.json(
        { success: false, message: "Contact number must be 10 digits" },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};
    if (name) updates.name = name;
    if (contactInfo) updates.contact_info = contactInfo;

    if (address && address !== existing.address) {
      updates.address = address;
      const geo = await geocodeAddress(address);
      if (geo) {
        updates.latitude = geo.latitude;
        updates.longitude = geo.longitude;
      }
    }

    if (avatarFile && avatarFile.size > 0) {
      const uploaded = await uploadImageToStorage(
        avatarFile,
        "avatars",
        existing.id
      );
      if (existing.avatar_path) {
        await deleteImageFromStorage("avatars", existing.avatar_path);
      }
      updates.avatar_url = uploaded.url;
      updates.avatar_path = uploaded.path;
    }

    const updated = await updateDemoUser(existing.id, updates);
    return NextResponse.json({
      success: true,
      message: "Profile updated successfully",
      user: updated,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to update profile",
      },
      { status: 500 }
    );
  }
}
