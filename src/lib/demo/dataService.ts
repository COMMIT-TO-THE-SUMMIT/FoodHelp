import {
  DEMO_USERS_SEED,
  createInitialFoodPosts,
  createInitialNotifications,
  getMemoryDemoStore,
  haversineKm,
  resetMemoryDemoStore,
} from "./seedData";
import { getSupabaseAdmin, isServerSupabaseConfigured } from "../supabase/server";
import { deleteImageFromStorage } from "../supabase/storage";
import type { DemoUser, FoodPost, NotificationItem } from "@/types";

interface JoinedRestaurant {
  name?: string;
  address?: string;
  contact_info?: string;
}

type FoodPostRow = FoodPost & {
  users?: JoinedRestaurant | null;
};

function mapFoodPostWithRestaurant(row: FoodPostRow): FoodPost {
  const { users: restaurant, ...post } = row;
  return {
    ...post,
    restaurant_name: restaurant?.name ?? post.restaurant_name,
    restaurant_address: restaurant?.address ?? post.restaurant_address,
    restaurant_contact: restaurant?.contact_info ?? post.restaurant_contact,
  };
}

function shouldUseMemoryFallback(): boolean {
  if (isServerSupabaseConfigured()) {
    return false;
  }
  if (process.env.VERCEL === "1" || process.env.NODE_ENV === "production") {
    throw new Error(
      "Supabase is required in production. Configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return true;
}

export async function syncExpiredFoodPosts(): Promise<void> {
  const nowIso = new Date().toISOString();

  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    store.foodPosts.forEach((p) => {
      if (
        (p.status === "available" || p.status === "claimed") &&
        new Date(p.expiry_time).getTime() <= Date.now()
      ) {
        p.status = "expired";
        p.expired_at = nowIso;
        p.updated_at = nowIso;
      }
    });
    return;
  }

  const supabase = getSupabaseAdmin();
  await supabase
    .from("food_posts")
    .update({ status: "expired", expired_at: nowIso })
    .in("status", ["available", "claimed"])
    .lte("expiry_time", nowIso);
}

export async function listDemoUsers(): Promise<DemoUser[]> {
  if (shouldUseMemoryFallback()) {
    return getMemoryDemoStore().users;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .order("role", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data as DemoUser[]) || [];
}

export async function getDemoUserById(userId: string): Promise<DemoUser | null> {
  if (shouldUseMemoryFallback()) {
    return getMemoryDemoStore().users.find((u) => u.id === userId) || null;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as DemoUser) || null;
}

export async function updateDemoUser(
  userId: string,
  updates: Partial<DemoUser>
): Promise<DemoUser> {
  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const idx = store.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error("Demo user not found");
    store.users[idx] = {
      ...store.users[idx],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    return store.users[idx];
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("users")
    .update(updates)
    .eq("id", userId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as DemoUser;
}

export async function listAvailableFoodPosts(): Promise<FoodPost[]> {
  await syncExpiredFoodPosts();

  if (shouldUseMemoryFallback()) {
    return getMemoryDemoStore()
      .foodPosts.filter((p) => p.status === "available")
      .sort(
        (a, b) =>
          new Date(b.created_at || 0).getTime() -
          new Date(a.created_at || 0).getTime()
      );
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("food_posts")
    .select("*, users!food_posts_restaurant_id_fkey(name, address, contact_info)")
    .eq("status", "available")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data as FoodPostRow[]) || []).map(mapFoodPostWithRestaurant);
}

export async function listFoodPostsByRestaurant(
  restaurantId: string
): Promise<FoodPost[]> {
  await syncExpiredFoodPosts();

  if (shouldUseMemoryFallback()) {
    return getMemoryDemoStore()
      .foodPosts.filter((p) => p.restaurant_id === restaurantId)
      .sort(
        (a, b) =>
          new Date(b.created_at || 0).getTime() -
          new Date(a.created_at || 0).getTime()
      );
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("food_posts")
    .select("*, users!food_posts_restaurant_id_fkey(name, address, contact_info)")
    .eq("restaurant_id", restaurantId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data as FoodPostRow[]) || []).map(mapFoodPostWithRestaurant);
}

export async function listClaimedFoodPostsByNgo(
  ngoId: string
): Promise<FoodPost[]> {
  await syncExpiredFoodPosts();

  if (shouldUseMemoryFallback()) {
    return getMemoryDemoStore()
      .foodPosts.filter(
        (p) =>
          p.claimed_by === ngoId &&
          (p.status === "claimed" || p.status === "collected")
      )
      .sort(
        (a, b) =>
          new Date(b.updated_at || 0).getTime() -
          new Date(a.updated_at || 0).getTime()
      );
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("food_posts")
    .select("*, users!food_posts_restaurant_id_fkey(name, address, contact_info)")
    .eq("claimed_by", ngoId)
    .in("status", ["claimed", "collected"])
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data as FoodPostRow[]) || []).map(mapFoodPostWithRestaurant);
}

export async function listNearbyFoodPosts(
  ngoLat: number,
  ngoLng: number,
  radiusKm: number
): Promise<FoodPost[]> {
  await syncExpiredFoodPosts();

  if (shouldUseMemoryFallback()) {
    return getMemoryDemoStore()
      .foodPosts.filter((p) => p.status === "available")
      .map((p) => ({
        ...p,
        distance_km: haversineKm(ngoLat, ngoLng, p.latitude, p.longitude),
      }))
      .filter((p) => (p.distance_km ?? 999) <= radiusKm)
      .sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0));
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc("nearby_food_posts", {
    ngo_lat: ngoLat,
    ngo_lng: ngoLng,
    radius_km: radiusKm,
  });

  if (error) throw new Error(error.message);
  return (data as FoodPost[]) || [];
}

export async function getFoodPostById(id: string): Promise<FoodPost | null> {
  if (shouldUseMemoryFallback()) {
    return getMemoryDemoStore().foodPosts.find((p) => p.id === id) || null;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("food_posts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as FoodPost) || null;
}

export async function createFoodPostRecord(
  input: Omit<FoodPost, "id" | "created_at" | "updated_at">
): Promise<FoodPost> {
  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const rest = store.users.find((u) => u.id === input.restaurant_id);
    const now = new Date().toISOString();
    const created: FoodPost = {
      ...input,
      id: crypto.randomUUID(),
      restaurant_name: rest?.name,
      restaurant_address: rest?.address,
      restaurant_contact: rest?.contact_info,
      created_at: now,
      updated_at: now,
    };
    store.foodPosts.unshift(created);
    return created;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("food_posts")
    .insert({
      restaurant_id: input.restaurant_id,
      food_name: input.food_name,
      quantity: input.quantity,
      description: input.description,
      expiry_time: input.expiry_time,
      address: input.address,
      latitude: input.latitude,
      longitude: input.longitude,
      status: input.status,
      image_url: input.image_url,
      image_path: input.image_path,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as FoodPost;
}

export async function updateFoodPostRecord(
  id: string,
  updates: Partial<FoodPost>
): Promise<FoodPost> {
  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const idx = store.foodPosts.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error("Food post not found");
    store.foodPosts[idx] = {
      ...store.foodPosts[idx],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    return store.foodPosts[idx];
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("food_posts")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as FoodPost;
}

export async function deleteFoodPostRecord(id: string): Promise<void> {
  const existing = await getFoodPostById(id);
  if (existing?.image_path) {
    await deleteImageFromStorage("food-images", existing.image_path);
  }

  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    store.foodPosts = store.foodPosts.filter((p) => p.id !== id);
    return;
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("food_posts").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function createNotifications(
  items: Omit<NotificationItem, "id" | "created_at">[]
): Promise<void> {
  if (!items.length) return;

  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const now = new Date().toISOString();
    items.forEach((item) => {
      store.notifications.unshift({
        ...item,
        id: crypto.randomUUID(),
        created_at: now,
      });
    });
    return;
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("notifications").insert(items);
  if (error) {
    console.warn("Failed to insert notifications:", error.message);
  }
}

export async function listNotificationsForUser(
  userId: string
): Promise<NotificationItem[]> {
  if (shouldUseMemoryFallback()) {
    return getMemoryDemoStore()
      .notifications.filter((n) => n.user_id === userId)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) throw new Error(error.message);
  return (data as NotificationItem[]) || [];
}

export async function markNotificationRead(id: string): Promise<void> {
  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const item = store.notifications.find((n) => n.id === id);
    if (item) item.is_read = true;
    return;
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function claimFoodPostAtomic(
  id: string,
  ngoId: string
): Promise<FoodPost | null> {
  await syncExpiredFoodPosts();
  const nowIso = new Date().toISOString();

  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const post = store.foodPosts.find((p) => p.id === id);
    if (!post || post.status !== "available") return null;
    if (new Date(post.expiry_time).getTime() <= Date.now()) {
      post.status = "expired";
      post.expired_at = nowIso;
      return null;
    }
    post.status = "claimed";
    post.claimed_by = ngoId;
    post.claimed_at = nowIso;
    post.updated_at = nowIso;
    return post;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("food_posts")
    .update({
      status: "claimed",
      claimed_by: ngoId,
      claimed_at: nowIso,
    })
    .eq("id", id)
    .eq("status", "available")
    .gt("expiry_time", nowIso)
    .select("*")
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as FoodPost) || null;
}

export async function collectFoodPostAtomic(
  id: string
): Promise<FoodPost | null> {
  const nowIso = new Date().toISOString();

  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const post = store.foodPosts.find((p) => p.id === id);
    if (!post || post.status !== "claimed") return null;
    post.status = "collected";
    post.collected_at = nowIso;
    post.updated_at = nowIso;
    return post;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("food_posts")
    .update({
      status: "collected",
      collected_at: nowIso,
    })
    .eq("id", id)
    .eq("status", "claimed")
    .select("*")
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as FoodPost) || null;
}

export async function resetAllDemoData(): Promise<void> {
  if (shouldUseMemoryFallback()) {
    resetMemoryDemoStore();
    return;
  }

  const supabase = getSupabaseAdmin();

  // Clean up any uploaded images in Supabase Storage before resetting rows
  const { data: existingPosts } = await supabase
    .from("food_posts")
    .select("image_path")
    .not("image_path", "is", null);
  for (const row of existingPosts || []) {
    if (row.image_path) {
      await deleteImageFromStorage("food-images", row.image_path);
    }
  }

  const { data: existingUsers } = await supabase
    .from("users")
    .select("avatar_path")
    .not("avatar_path", "is", null);
  for (const row of existingUsers || []) {
    if (row.avatar_path) {
      await deleteImageFromStorage("avatars", row.avatar_path);
    }
  }

  // Clear current demo tables in dependency order
  const { error: delNotifErr } = await supabase
    .from("notifications")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (delNotifErr) throw new Error(delNotifErr.message);

  const { error: delPostsErr } = await supabase
    .from("food_posts")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (delPostsErr) throw new Error(delPostsErr.message);

  const { error: delUsersErr } = await supabase
    .from("users")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (delUsersErr) throw new Error(delUsersErr.message);

  // Re-insert seed users, food posts, and notifications
  const { error: usersErr } = await supabase
    .from("users")
    .insert(DEMO_USERS_SEED);
  if (usersErr) throw new Error(usersErr.message);

  const seedPosts = createInitialFoodPosts().map((p) => ({
    id: p.id,
    restaurant_id: p.restaurant_id,
    food_name: p.food_name,
    quantity: p.quantity,
    description: p.description,
    expiry_time: p.expiry_time,
    address: p.address,
    latitude: p.latitude,
    longitude: p.longitude,
    status: p.status,
    claimed_by: p.claimed_by,
    image_url: p.image_url,
    claimed_at: p.claimed_at ?? null,
    collected_at: p.collected_at ?? null,
  }));

  const { error: postsErr } = await supabase
    .from("food_posts")
    .insert(seedPosts);
  if (postsErr) throw new Error(postsErr.message);

  const seedNotifs = createInitialNotifications().map((n) => ({
    id: n.id,
    user_id: n.user_id,
    food_post_id: n.food_post_id,
    type: n.type,
    title: n.title,
    message: n.message,
    email_subject: n.email_subject,
    email_preview_html: n.email_preview_html,
    is_read: n.is_read,
  }));

  const { error: notifErr } = await supabase
    .from("notifications")
    .insert(seedNotifs);
  if (notifErr) throw new Error(notifErr.message);
}
