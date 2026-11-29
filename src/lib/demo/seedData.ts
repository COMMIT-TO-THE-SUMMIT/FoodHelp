import type { DemoUser, FoodClaim, FoodPost, NotificationItem } from "@/types";

export const DEMO_USERS_SEED: DemoUser[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    name: "The Majestic Kitchen",
    email: "majestic.kitchen@foodhelp.demo",
    role: "restaurant",
    address: "Sector V, Salt Lake, Kolkata 700091",
    contact_info: "9876543210",
    avatar_url: "/assets/food.jpg",
    latitude: 22.5735,
    longitude: 88.4331,
    is_demo: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    name: "Ballygunge Spice House",
    email: "ballygunge.spice@foodhelp.demo",
    role: "restaurant",
    address: "6 Ballygunge Place, Kolkata 700019",
    contact_info: "9876543211",
    avatar_url: "/assets/bp.jpg",
    latitude: 22.5269,
    longitude: 88.3659,
    is_demo: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222201",
    name: "HopeBridge Foundation",
    email: "hopebridge.ngo@foodhelp.demo",
    role: "ngo",
    address: "Salt Lake City Centre, Kolkata 700064",
    contact_info: "9876543220",
    avatar_url: "/assets/goonj.jpg",
    latitude: 22.588,
    longitude: 88.409,
    is_demo: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    name: "Annapurna Care Collective",
    email: "annapurna.ngo@foodhelp.demo",
    role: "ngo",
    address: "Park Street, Kolkata 700016",
    contact_info: "9876543221",
    avatar_url: "/assets/goonj.jpg",
    latitude: 22.5535,
    longitude: 88.3526,
    is_demo: true,
  },
];

const HOUR_MS = 3600 * 1000;
const MIN_MS = 60 * 1000;

export function createInitialFoodPosts(): FoodPost[] {
  const now = Date.now();
  return [
    {
      id: "33333333-3333-4333-8333-333333333301",
      restaurant_id: "11111111-1111-4111-8111-111111111101",
      restaurant_name: "The Majestic Kitchen",
      restaurant_address: "Sector V, Salt Lake, Kolkata 700091",
      restaurant_contact: "9876543210",
      food_name: "Vegetable Biryani & Raita",
      total_quantity: 40,
      remaining_quantity: 40,
      dietary_type: "Pure Veg",
      storage_type: "Hot",
      allergens: ["Dairy"],
      description:
        "Freshly prepared aromatic veg biryani packed in hygienic insulated trays for immediate community pickup.",
      expiry_time: new Date(now + 5 * HOUR_MS).toISOString(),
      address: "Sector V, Salt Lake, Kolkata 700091",
      latitude: 22.5735,
      longitude: 88.4331,
      status: "available",
      claimed_by: null,
      image_url: "/assets/food.jpg",
      created_at: new Date(now - 45 * MIN_MS).toISOString(),
      updated_at: new Date(now - 45 * MIN_MS).toISOString(),
    },
    {
      id: "33333333-3333-4333-8333-333333333302",
      restaurant_id: "11111111-1111-4111-8111-111111111101",
      restaurant_name: "The Majestic Kitchen",
      restaurant_address: "Sector V, Salt Lake, Kolkata 700091",
      restaurant_contact: "9876543210",
      food_name: "Paneer Butter Masala & Naan",
      total_quantity: 25,
      remaining_quantity: 25,
      dietary_type: "Pure Veg",
      storage_type: "Hot",
      allergens: ["Dairy", "Gluten"],
      description:
        "Surplus banquet trays kept warm and sealed for same-day distribution.",
      expiry_time: new Date(now + 4 * HOUR_MS).toISOString(),
      address: "Salt Lake Karunamoyee, Kolkata 700091",
      latitude: 22.5845,
      longitude: 88.421,
      status: "available",
      claimed_by: null,
      image_url: "/assets/bp.jpg",
      created_at: new Date(now - 35 * MIN_MS).toISOString(),
      updated_at: new Date(now - 35 * MIN_MS).toISOString(),
    },
    {
      id: "33333333-3333-4333-8333-333333333303",
      restaurant_id: "11111111-1111-4111-8111-111111111102",
      restaurant_name: "Ballygunge Spice House",
      restaurant_address: "6 Ballygunge Place, Kolkata 700019",
      restaurant_contact: "9876543211",
      food_name: "Steamed Rice & Dal Tadka",
      total_quantity: 50,
      remaining_quantity: 50,
      dietary_type: "Vegan",
      storage_type: "Hot",
      allergens: [],
      description:
        "Hot lunch surplus ready for immediate pickup at the side service gate.",
      expiry_time: new Date(now + 6 * HOUR_MS).toISOString(),
      address: "6 Ballygunge Place, Kolkata 700019",
      latitude: 22.5269,
      longitude: 88.3659,
      status: "available",
      claimed_by: null,
      image_url: "/assets/dal-rice.jpg",
      created_at: new Date(now - 30 * MIN_MS).toISOString(),
      updated_at: new Date(now - 30 * MIN_MS).toISOString(),
    },
    {
      id: "33333333-3333-4333-8333-333333333304",
      restaurant_id: "11111111-1111-4111-8111-111111111101",
      restaurant_name: "The Majestic Kitchen",
      restaurant_address: "Sector V, Salt Lake, Kolkata 700091",
      restaurant_contact: "9876543210",
      food_name: "Chicken Tikka Wraps",
      total_quantity: 30,
      remaining_quantity: 30,
      dietary_type: "Halal",
      storage_type: "Room Temp",
      allergens: ["Gluten", "Dairy"],
      description:
        "Individually wrapped whole-wheat chicken tikka wraps packed in clean catering boxes.",
      expiry_time: new Date(now + 7 * HOUR_MS).toISOString(),
      address: "Chingrighata, EM Bypass, Kolkata 700105",
      latitude: 22.564,
      longitude: 88.412,
      status: "available",
      claimed_by: null,
      image_url: "/assets/chicken-tikka-wraps.jpg",
      created_at: new Date(now - 20 * MIN_MS).toISOString(),
      updated_at: new Date(now - 20 * MIN_MS).toISOString(),
    },
    {
      id: "33333333-3333-4333-8333-333333333305",
      restaurant_id: "11111111-1111-4111-8111-111111111102",
      restaurant_name: "Ballygunge Spice House",
      restaurant_address: "6 Ballygunge Place, Kolkata 700019",
      restaurant_contact: "9876543211",
      food_name: "Mixed Fruit & Breakfast Boxes",
      total_quantity: 35,
      remaining_quantity: 35,
      dietary_type: "Vegan",
      storage_type: "Refrigerated",
      allergens: ["Nuts"],
      description:
        "Chilled morning buffet fruit and granola boxes stored safely in cold containers.",
      expiry_time: new Date(now + 8 * HOUR_MS).toISOString(),
      address: "Park Circus, Kolkata 700017",
      latitude: 22.543,
      longitude: 88.368,
      status: "available",
      claimed_by: null,
      image_url: "/assets/food.jpg",
      created_at: new Date(now - 15 * MIN_MS).toISOString(),
      updated_at: new Date(now - 15 * MIN_MS).toISOString(),
    },
  ];
}

export function createInitialFoodClaims(): FoodClaim[] {
  return [];
}

export function createInitialNotifications(): NotificationItem[] {
  return [];
}

/**
 * In-memory fallback store used ONLY when Supabase env vars are not yet configured.
 * Allows reviewers to run `npm run dev` immediately without external keys.
 */
interface MemoryStore {
  users: DemoUser[];
  foodPosts: FoodPost[];
  foodClaims: FoodClaim[];
  notifications: NotificationItem[];
}

const globalForDemo = globalThis as unknown as {
  __foodhelpDemoStore?: MemoryStore;
};

export function getMemoryDemoStore(): MemoryStore {
  if (!globalForDemo.__foodhelpDemoStore) {
    globalForDemo.__foodhelpDemoStore = {
      users: structuredClone(DEMO_USERS_SEED),
      foodPosts: createInitialFoodPosts(),
      foodClaims: createInitialFoodClaims(),
      notifications: createInitialNotifications(),
    };
  }
  return globalForDemo.__foodhelpDemoStore;
}

export function resetMemoryDemoStore(): MemoryStore {
  globalForDemo.__foodhelpDemoStore = {
    users: structuredClone(DEMO_USERS_SEED),
    foodPosts: createInitialFoodPosts(),
    foodClaims: createInitialFoodClaims(),
    notifications: createInitialNotifications(),
  };
  return globalForDemo.__foodhelpDemoStore;
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}
