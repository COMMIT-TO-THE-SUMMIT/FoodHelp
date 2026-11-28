import {
  DEMO_USERS_SEED,
  createInitialFoodClaims,
  createInitialFoodPosts,
  createInitialNotifications,
  getMemoryDemoStore,
  haversineKm,
  resetMemoryDemoStore,
} from "./seedData";
import { DIETARY_TYPES } from "@/lib/format";
import { getSupabaseAdmin, isServerSupabaseConfigured } from "../supabase/server";
import { deleteImageFromStorage } from "../supabase/storage";
import type {
  AllergenType,
  ClaimedFoodRecord,
  DemoUser,
  DietaryBreakdownItem,
  DietaryType,
  FoodClaim,
  FoodPost,
  ImpactLedgerRow,
  ImpactMetricsSummary,
  ImpactReportResponse,
  NotificationItem,
  PartnerLeaderboardEntry,
  StorageType,
  TrendPoint,
} from "@/types";

interface JoinedRestaurant {
  name?: string;
  address?: string;
  contact_info?: string;
}

type FoodPostRow = FoodPost & {
  users?: JoinedRestaurant | null;
};

type FoodClaimRow = FoodClaim & {
  users?: JoinedRestaurant | null;
};

type ClaimedFoodJoinRow = FoodClaim & {
  food_posts?: FoodPostRow | null;
};

function mapFoodPostWithRestaurant(row: FoodPostRow): FoodPost {
  const { users: restaurant, ...post } = row;
  return {
    ...post,
    allergens: Array.isArray(post.allergens) ? post.allergens : [],
    restaurant_name: restaurant?.name ?? post.restaurant_name,
    restaurant_address: restaurant?.address ?? post.restaurant_address,
    restaurant_contact: restaurant?.contact_info ?? post.restaurant_contact,
  };
}

function mapFoodClaimWithNgo(row: FoodClaimRow): FoodClaim {
  const { users: ngo, ...claim } = row;
  return {
    ...claim,
    ngo_name: ngo?.name ?? claim.ngo_name,
    ngo_address: ngo?.address ?? claim.ngo_address,
    ngo_contact: ngo?.contact_info ?? claim.ngo_contact,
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
    const expiredPostIds = new Set<string>();

    store.foodPosts.forEach((p) => {
      if (
        (p.status === "available" || p.status === "claimed") &&
        new Date(p.expiry_time).getTime() <= Date.now()
      ) {
        p.status = "expired";
        p.expired_at = nowIso;
        p.updated_at = nowIso;
        expiredPostIds.add(p.id);
      }
    });

    if (expiredPostIds.size > 0) {
      store.foodClaims.forEach((c) => {
        if (expiredPostIds.has(c.food_post_id) && c.status === "claimed") {
          c.status = "expired";
        }
      });
    }
    return;
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.rpc("sync_expired_food_posts");
  if (error) {
    console.warn("sync_expired_food_posts RPC fallback:", error.message);
  }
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
      .foodPosts.filter((p) => p.status === "available" && p.remaining_quantity > 0)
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
    .gt("remaining_quantity", 0)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data as FoodPostRow[]) || []).map(mapFoodPostWithRestaurant);
}

export async function listFoodPostsByRestaurant(
  restaurantId: string
): Promise<FoodPost[]> {
  await syncExpiredFoodPosts();

  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const userMap = new Map(store.users.map((u) => [u.id, u]));
    return store.foodPosts
      .filter((p) => p.restaurant_id === restaurantId)
      .sort(
        (a, b) =>
          new Date(b.created_at || 0).getTime() -
          new Date(a.created_at || 0).getTime()
      )
      .map((post) => ({
        ...post,
        claims: store.foodClaims
          .filter((c) => c.food_post_id === post.id)
          .sort(
            (a, b) =>
              new Date(b.claimed_at).getTime() -
              new Date(a.claimed_at).getTime()
          )
          .map((c) => {
            const ngo = userMap.get(c.ngo_id);
            return {
              ...c,
              ngo_name: ngo?.name ?? c.ngo_name,
              ngo_contact: ngo?.contact_info ?? c.ngo_contact,
              ngo_address: ngo?.address ?? c.ngo_address,
            };
          }),
      }));
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("food_posts")
    .select("*, users!food_posts_restaurant_id_fkey(name, address, contact_info)")
    .eq("restaurant_id", restaurantId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  const posts = ((data as FoodPostRow[]) || []).map(mapFoodPostWithRestaurant);
  if (posts.length === 0) return posts;

  const postIds = posts.map((p) => p.id);
  const { data: claimsData, error: claimsErr } = await supabase
    .from("food_claims")
    .select("*, users!food_claims_ngo_id_fkey(name, address, contact_info)")
    .in("food_post_id", postIds)
    .order("claimed_at", { ascending: false });

  if (claimsErr) throw new Error(claimsErr.message);

  const claimsByPost = new Map<string, FoodClaim[]>();
  for (const row of (claimsData as FoodClaimRow[]) || []) {
    const mapped = mapFoodClaimWithNgo(row);
    const list = claimsByPost.get(mapped.food_post_id) || [];
    list.push(mapped);
    claimsByPost.set(mapped.food_post_id, list);
  }

  return posts.map((post) => ({
    ...post,
    claims: claimsByPost.get(post.id) || [],
  }));
}

export async function listClaimedFoodPostsByNgo(
  ngoId: string
): Promise<ClaimedFoodRecord[]> {
  await syncExpiredFoodPosts();

  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const postMap = new Map(store.foodPosts.map((p) => [p.id, p]));
    const userMap = new Map(store.users.map((u) => [u.id, u]));

    return store.foodClaims
      .filter(
        (c) =>
          c.ngo_id === ngoId &&
          (c.status === "claimed" || c.status === "collected")
      )
      .sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === "claimed" ? -1 : 1;
        }
        return (
          new Date(b.claimed_at).getTime() - new Date(a.claimed_at).getTime()
        );
      })
      .map((claim): ClaimedFoodRecord | null => {
        const post = postMap.get(claim.food_post_id);
        if (!post) return null;
        const restaurant = userMap.get(post.restaurant_id);
        return {
          ...claim,
          food_post: {
            ...post,
            restaurant_name: restaurant?.name ?? post.restaurant_name,
            restaurant_address: restaurant?.address ?? post.restaurant_address,
            restaurant_contact:
              restaurant?.contact_info ?? post.restaurant_contact,
          },
        };
      })
      .filter((item): item is ClaimedFoodRecord => item !== null);
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("food_claims")
    .select(
      "*, food_posts!food_claims_food_post_id_fkey(*, users!food_posts_restaurant_id_fkey(name, address, contact_info))"
    )
    .eq("ngo_id", ngoId)
    .in("status", ["claimed", "collected"])
    .order("claimed_at", { ascending: false });

  if (error) throw new Error(error.message);

  const records = ((data as ClaimedFoodJoinRow[]) || [])
    .filter((row) => Boolean(row.food_posts))
    .map((row) => {
      const { food_posts: parent, ...claim } = row;
      return {
        ...claim,
        food_post: mapFoodPostWithRestaurant(parent as FoodPostRow),
      } satisfies ClaimedFoodRecord;
    });

  records.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === "claimed" ? -1 : 1;
    }
    return new Date(b.claimed_at).getTime() - new Date(a.claimed_at).getTime();
  });

  return records;
}

export interface NearbyFoodFilters {
  dietaryType?: DietaryType | null;
  storageType?: StorageType | null;
  excludeAllergens?: AllergenType[];
}

export async function listNearbyFoodPosts(
  ngoLat: number,
  ngoLng: number,
  radiusKm: number,
  filters?: NearbyFoodFilters
): Promise<FoodPost[]> {
  await syncExpiredFoodPosts();
  const excludedSet = new Set(filters?.excludeAllergens || []);

  if (shouldUseMemoryFallback()) {
    return getMemoryDemoStore()
      .foodPosts.filter((p) => {
        if (p.status !== "available" || p.remaining_quantity <= 0) return false;
        if (filters?.dietaryType && p.dietary_type !== filters.dietaryType) {
          return false;
        }
        if (filters?.storageType && p.storage_type !== filters.storageType) {
          return false;
        }
        if (
          excludedSet.size > 0 &&
          p.allergens.some((a) => excludedSet.has(a))
        ) {
          return false;
        }
        return true;
      })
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
    p_dietary_type: filters?.dietaryType ?? null,
    p_storage_type: filters?.storageType ?? null,
  });

  if (error) throw new Error(error.message);
  const rows = ((data as FoodPost[]) || []).map((row) => ({
    ...row,
    allergens: Array.isArray(row.allergens) ? row.allergens : [],
  }));

  if (excludedSet.size === 0) return rows;
  return rows.filter((p) => !p.allergens.some((a) => excludedSet.has(a)));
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
      total_quantity: input.total_quantity,
      remaining_quantity: input.remaining_quantity,
      dietary_type: input.dietary_type,
      storage_type: input.storage_type,
      allergens: input.allergens,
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
    store.foodClaims = store.foodClaims.filter((c) => c.food_post_id !== id);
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

export type ClaimIntentResult =
  | { status: "ok"; post: FoodPost; claim: FoodClaim }
  | { status: "duplicate" }
  | { status: "unavailable" };

export type CollectPortionResult =
  | { status: "ok"; post: FoodPost; claim: FoodClaim }
  | { status: "invalid_quantity"; remainingQuantity: number }
  | { status: "unavailable" };

interface ClaimIntentRpcRow {
  outcome: "ok" | "duplicate" | "unavailable";
  claim_id: string | null;
  food_post_id: string;
  ngo_id: string;
  claimed_quantity: number;
  claim_status: "claimed" | "collected" | "expired" | null;
  claimed_at: string | null;
  remaining_quantity: number;
  post_status: FoodPost["status"] | null;
}

interface CollectPortionRpcRow {
  claim_id: string;
  food_post_id: string;
  ngo_id: string;
  claimed_quantity: number;
  claim_status: "claimed" | "collected" | "expired";
  claimed_at: string;
  collected_at: string;
  remaining_quantity: number;
  post_status: FoodPost["status"];
}

export async function claimFoodIntentAtomic(
  foodId: string,
  ngoId: string
): Promise<ClaimIntentResult> {
  await syncExpiredFoodPosts();
  const nowIso = new Date().toISOString();

  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const post = store.foodPosts.find((p) => p.id === foodId);
    if (!post || post.status !== "available" || post.remaining_quantity <= 0) {
      return { status: "unavailable" };
    }

    if (new Date(post.expiry_time).getTime() <= Date.now()) {
      post.status = "expired";
      post.expired_at = nowIso;
      return { status: "unavailable" };
    }

    const alreadyClaimed = store.foodClaims.some(
      (c) =>
        c.food_post_id === foodId &&
        c.ngo_id === ngoId &&
        c.status === "claimed"
    );
    if (alreadyClaimed) {
      return { status: "duplicate" };
    }

    const ngo = store.users.find((u) => u.id === ngoId);
    const claim: FoodClaim = {
      id: crypto.randomUUID(),
      food_post_id: post.id,
      ngo_id: ngoId,
      ngo_name: ngo?.name,
      ngo_contact: ngo?.contact_info,
      ngo_address: ngo?.address,
      claimed_quantity: 0,
      status: "claimed",
      claimed_at: nowIso,
      collected_at: null,
    };
    store.foodClaims.unshift(claim);

    return { status: "ok", post, claim };
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc("claim_food_portion", {
    p_food_id: foodId,
    p_ngo_id: ngoId,
  });

  if (error) throw new Error(error.message);

  const row = Array.isArray(data)
    ? (data[0] as ClaimIntentRpcRow | undefined)
    : (data as ClaimIntentRpcRow | null);

  if (!row || row.outcome === "unavailable") {
    return { status: "unavailable" };
  }
  if (row.outcome === "duplicate") {
    return { status: "duplicate" };
  }
  if (!row.claim_id || !row.claim_status || !row.claimed_at) {
    return { status: "unavailable" };
  }

  const post = await getFoodPostById(foodId);
  if (!post) return { status: "unavailable" };

  const claim: FoodClaim = {
    id: row.claim_id,
    food_post_id: row.food_post_id,
    ngo_id: row.ngo_id,
    claimed_quantity: row.claimed_quantity,
    status: row.claim_status,
    claimed_at: row.claimed_at,
    collected_at: null,
  };

  return { status: "ok", post, claim };
}

export async function collectFoodPortionAtomic({
  foodPostId,
  claimId,
  ngoId,
  collectedQuantity,
}: {
  foodPostId: string;
  claimId?: string;
  ngoId?: string;
  collectedQuantity: number;
}): Promise<CollectPortionResult> {
  await syncExpiredFoodPosts();
  if (!Number.isInteger(collectedQuantity) || collectedQuantity <= 0) {
    return { status: "invalid_quantity", remainingQuantity: 0 };
  }

  const nowIso = new Date().toISOString();

  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    const post = store.foodPosts.find((p) => p.id === foodPostId);
    if (!post || post.status !== "available" || post.remaining_quantity <= 0) {
      return { status: "unavailable" };
    }

    if (new Date(post.expiry_time).getTime() <= Date.now()) {
      post.status = "expired";
      post.expired_at = nowIso;
      return { status: "unavailable" };
    }

    const claim = store.foodClaims.find((c) => {
      if (claimId) {
        return c.id === claimId && c.food_post_id === foodPostId;
      }
      if (ngoId) {
        return (
          c.food_post_id === foodPostId &&
          c.ngo_id === ngoId &&
          c.status === "claimed"
        );
      }
      return c.food_post_id === foodPostId && c.status === "claimed";
    });

    if (!claim || claim.status !== "claimed") {
      return { status: "unavailable" };
    }

    if (collectedQuantity > post.remaining_quantity) {
      return {
        status: "invalid_quantity",
        remainingQuantity: post.remaining_quantity,
      };
    }

    claim.claimed_quantity = collectedQuantity;
    claim.status = "collected";
    claim.collected_at = nowIso;

    post.remaining_quantity -= collectedQuantity;
    if (post.remaining_quantity === 0) {
      post.status = "collected";
      post.collected_at = nowIso;
      store.foodClaims.forEach((c) => {
        if (
          c.food_post_id === post.id &&
          c.status === "claimed" &&
          c.id !== claim.id
        ) {
          c.status = "expired";
        }
      });
    }
    post.updated_at = nowIso;

    return { status: "ok", post, claim };
  }

  const supabase = getSupabaseAdmin();
  let targetClaimId = claimId;
  let targetNgoId = ngoId;

  if (!targetClaimId || !targetNgoId) {
    let query = supabase
      .from("food_claims")
      .select("id, ngo_id")
      .eq("food_post_id", foodPostId)
      .eq("status", "claimed")
      .order("claimed_at", { ascending: true })
      .limit(1);

    if (targetClaimId) {
      query = query.eq("id", targetClaimId);
    } else if (targetNgoId) {
      query = query.eq("ngo_id", targetNgoId);
    }

    const { data: foundClaim, error: findErr } = await query.maybeSingle();
    if (findErr) throw new Error(findErr.message);
    const matched = foundClaim as { id: string; ngo_id: string } | null;
    if (!matched) return { status: "unavailable" };
    targetClaimId = matched.id;
    targetNgoId = matched.ngo_id;
  }

  const { data, error } = await supabase.rpc("collect_food_portion", {
    p_claim_id: targetClaimId,
    p_food_id: foodPostId,
    p_ngo_id: targetNgoId,
    p_quantity: collectedQuantity,
  });

  if (error) throw new Error(error.message);

  const row = Array.isArray(data)
    ? (data[0] as CollectPortionRpcRow | undefined)
    : (data as CollectPortionRpcRow | null);

  if (!row) {
    const post = await getFoodPostById(foodPostId);
    if (
      post &&
      post.status === "available" &&
      post.remaining_quantity > 0 &&
      collectedQuantity > post.remaining_quantity
    ) {
      return {
        status: "invalid_quantity",
        remainingQuantity: post.remaining_quantity,
      };
    }
    return { status: "unavailable" };
  }

  const updatedPost = await getFoodPostById(foodPostId);
  if (!updatedPost) return { status: "unavailable" };

  const updatedClaim: FoodClaim = {
    id: row.claim_id,
    food_post_id: row.food_post_id,
    ngo_id: row.ngo_id,
    claimed_quantity: row.claimed_quantity,
    status: row.claim_status,
    claimed_at: row.claimed_at,
    collected_at: row.collected_at,
  };

  return { status: "ok", post: updatedPost, claim: updatedClaim };
}

export async function resetAllDemoData(): Promise<void> {
  if (shouldUseMemoryFallback()) {
    resetMemoryDemoStore();
    return;
  }

  const supabase = getSupabaseAdmin();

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

  const { error: delNotifErr } = await supabase
    .from("notifications")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (delNotifErr) throw new Error(delNotifErr.message);

  const { error: delClaimsErr } = await supabase
    .from("food_claims")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (delClaimsErr) throw new Error(delClaimsErr.message);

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

  const { error: usersErr } = await supabase
    .from("users")
    .insert(DEMO_USERS_SEED);
  if (usersErr) throw new Error(usersErr.message);

  const seedPosts = createInitialFoodPosts().map((p) => ({
    id: p.id,
    restaurant_id: p.restaurant_id,
    food_name: p.food_name,
    total_quantity: p.total_quantity,
    remaining_quantity: p.remaining_quantity,
    dietary_type: p.dietary_type,
    storage_type: p.storage_type,
    allergens: p.allergens,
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
    created_at: p.created_at,
  }));

  const { error: postsErr } = await supabase
    .from("food_posts")
    .insert(seedPosts);
  if (postsErr) throw new Error(postsErr.message);

  const seedClaims = createInitialFoodClaims().map((c) => ({
    id: c.id,
    food_post_id: c.food_post_id,
    ngo_id: c.ngo_id,
    claimed_quantity: c.claimed_quantity,
    status: c.status,
    claimed_at: c.claimed_at,
    collected_at: c.collected_at ?? null,
  }));

  if (seedClaims.length > 0) {
    const { error: claimsErr } = await supabase
      .from("food_claims")
      .insert(seedClaims);
    if (claimsErr) throw new Error(claimsErr.message);
  }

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

  if (seedNotifs.length > 0) {
    const { error: notifErr } = await supabase
      .from("notifications")
      .insert(seedNotifs);
    if (notifErr) throw new Error(notifErr.message);
  }
}

// -----------------------------------------------------------------------------
// Impact & CSR Analytics Aggregation (100% Parity: Supabase & Memory)
// -----------------------------------------------------------------------------
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function toISODateKey(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

function summarizeLedgerRows(
  rows: ImpactLedgerRow[],
  users: DemoUser[]
): ImpactMetricsSummary {
  const totalMealsRescued = rows.reduce((sum, r) => sum + r.mealsRescued, 0);
  const foodWeightSavedKg = round2(totalMealsRescued * 0.4);
  const co2PreventedKg = round2(totalMealsRescued * 1.05);

  const dietaryMap = new Map<DietaryType, number>();
  for (const dt of DIETARY_TYPES) {
    dietaryMap.set(dt, 0);
  }
  for (const row of rows) {
    dietaryMap.set(
      row.dietaryType,
      (dietaryMap.get(row.dietaryType) ?? 0) + row.mealsRescued
    );
  }

  const dietaryBreakdown: DietaryBreakdownItem[] = DIETARY_TYPES.map((dt) => {
    const meals = dietaryMap.get(dt) ?? 0;
    const percentage =
      totalMealsRescued > 0 ? Math.round((meals / totalMealsRescued) * 100) : 0;
    return { dietaryType: dt, meals, percentage };
  });

  // 7-day rolling trend ending today
  const dayBuckets = new Map<string, number>();
  const trend7Days: TrendPoint[] = [];
  const today = new Date();
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today.getTime() - offset * 24 * 3600 * 1000);
    const dateKey = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
    });
    dayBuckets.set(dateKey, 0);
    trend7Days.push({ date: dateKey, label, meals: 0 });
  }

  for (const row of rows) {
    const key = toISODateKey(row.collectedAt);
    if (dayBuckets.has(key)) {
      dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + row.mealsRescued);
    }
  }

  for (const point of trend7Days) {
    point.meals = dayBuckets.get(point.date) ?? 0;
  }

  const restaurantsCount = users.filter((u) => u.role === "restaurant").length;
  const ngosCount = users.filter((u) => u.role === "ngo").length;

  return {
    totalMealsRescued,
    foodWeightSavedKg,
    co2PreventedKg,
    activePartnersCount: users.length,
    restaurantsCount,
    ngosCount,
    collectedClaimsCount: rows.length,
    dietaryBreakdown,
    trend7Days,
  };
}

function buildPartnerLeaderboard(
  rows: ImpactLedgerRow[],
  users: DemoUser[],
  role: "restaurant" | "ngo"
): PartnerLeaderboardEntry[] {
  const statsMap = new Map<string, { meals: number; pickups: number }>();

  for (const u of users) {
    if (u.role === role) {
      statsMap.set(u.id, { meals: 0, pickups: 0 });
    }
  }

  for (const row of rows) {
    const id = role === "restaurant" ? row.restaurantId : row.ngoId;
    const current = statsMap.get(id) ?? { meals: 0, pickups: 0 };
    current.meals += row.mealsRescued;
    current.pickups += 1;
    statsMap.set(id, current);
  }

  const userMap = new Map(users.map((u) => [u.id, u]));
  return Array.from(statsMap.entries())
    .map(([userId, stat]) => ({
      userId,
      name: userMap.get(userId)?.name || "Partner",
      role,
      meals: stat.meals,
      pickups: stat.pickups,
    }))
    .sort((a, b) => b.meals - a.meals);
}

export async function getImpactReport(
  userId?: string | null
): Promise<ImpactReportResponse> {
  await syncExpiredFoodPosts();

  let users: DemoUser[] = [];
  let posts: FoodPost[] = [];
  let collectedClaims: FoodClaim[] = [];

  if (shouldUseMemoryFallback()) {
    const store = getMemoryDemoStore();
    users = store.users;
    posts = store.foodPosts;
    collectedClaims = store.foodClaims.filter((c) => c.status === "collected");
  } else {
    const supabase = getSupabaseAdmin();
    const [usersRes, postsRes, claimsRes] = await Promise.all([
      supabase.from("users").select("*"),
      supabase.from("food_posts").select("*"),
      supabase
        .from("food_claims")
        .select("*")
        .eq("status", "collected")
        .order("collected_at", { ascending: false }),
    ]);

    if (usersRes.error) throw new Error(usersRes.error.message);
    if (postsRes.error) throw new Error(postsRes.error.message);
    if (claimsRes.error) throw new Error(claimsRes.error.message);

    users = (usersRes.data as DemoUser[]) || [];
    posts = (postsRes.data as FoodPost[]) || [];
    collectedClaims = (claimsRes.data as FoodClaim[]) || [];
  }

  const userMap = new Map(users.map((u) => [u.id, u]));
  const postMap = new Map(posts.map((p) => [p.id, p]));

  const ledger: ImpactLedgerRow[] = collectedClaims
    .map((claim) => {
      const post = postMap.get(claim.food_post_id);
      if (!post) return null;
      const restaurant = userMap.get(post.restaurant_id);
      const ngo = userMap.get(claim.ngo_id);
      const meals = claim.claimed_quantity;

      return {
        claimId: claim.id,
        foodPostId: post.id,
        collectedAt: claim.collected_at || claim.claimed_at,
        foodName: post.food_name,
        restaurantId: post.restaurant_id,
        restaurantName: restaurant?.name || post.restaurant_name || "Restaurant",
        ngoId: claim.ngo_id,
        ngoName: ngo?.name || claim.ngo_name || "NGO Partner",
        dietaryType: post.dietary_type || "Pure Veg",
        storageType: post.storage_type || "Hot",
        mealsRescued: meals,
        weightSavedKg: round2(meals * 0.4),
        co2PreventedKg: round2(meals * 1.05),
      } satisfies ImpactLedgerRow;
    })
    .filter((row): row is ImpactLedgerRow => row !== null)
    .sort(
      (a, b) =>
        new Date(b.collectedAt).getTime() - new Date(a.collectedAt).getTime()
    );

  const platformSummary = summarizeLedgerRows(ledger, users);
  const topRestaurants = buildPartnerLeaderboard(ledger, users, "restaurant");
  const topNgos = buildPartnerLeaderboard(ledger, users, "ngo");

  const activeUser = userId ? userMap.get(userId) ?? null : null;
  let persona: ImpactReportResponse["persona"] = null;

  if (activeUser) {
    const personaRows = ledger.filter((row) =>
      activeUser.role === "restaurant"
        ? row.restaurantId === activeUser.id
        : row.ngoId === activeUser.id
    );
    const personaSummary = summarizeLedgerRows(personaRows, users);
    persona = {
      ...personaSummary,
      user: activeUser,
    };
  }

  return {
    platform: {
      ...platformSummary,
      topRestaurants,
      topNgos,
    },
    persona,
    ledger,
  };
}
