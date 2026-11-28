import { NextResponse } from "next/server";
import { listDemoUsers } from "@/lib/demo/dataService";
import { isServerSupabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const users = await listDemoUsers();
    return NextResponse.json({
      success: true,
      users,
      storageMode: isServerSupabaseConfigured() ? "supabase" : "local-memory",
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to fetch demo users",
      },
      { status: 500 }
    );
  }
}
