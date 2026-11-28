import type { DemoUser, FoodPost, NotificationItem } from "@/types";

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
      quantity: "35 meals",
      description:
        "Freshly prepared aromatic veg biryani packed in hygienic insulated trays.",
      expiry_time: new Date(now + 5 * 3600 * 1000).toISOString(),
      address: "Sector V, Salt Lake, Kolkata 700091",
      latitude: 22.5735,
      longitude: 88.4331,
      status: "available",
      claimed_by: null,
      image_url: "/assets/food.jpg",
      created_at: new Date(now - 35 * 60 * 1000).toISOString(),
      updated_at: new Date(now - 35 * 60 * 1000).toISOString(),
    },
    {
      id: "33333333-3333-4333-8333-333333333302",
      restaurant_id: "11111111-1111-4111-8111-111111111101",
      restaurant_name: "The Majestic Kitchen",
      restaurant_address: "Sector V, Salt Lake, Kolkata 700091",
      restaurant_contact: "9876543210",
      food_name: "Paneer Butter Masala & Naan",
      quantity: "20 boxes",
      description:
        "Surplus banquet trays kept warm and sealed for same-day distribution.",
      expiry_time: new Date(now + 4 * 3600 * 1000).toISOString(),
      address: "New Town Action Area I, Kolkata 700156",
      latitude: 22.5812,
      longitude: 88.4589,
      status: "available",
      claimed_by: null,
      image_url: "/assets/bp.jpg",
      created_at: new Date(now - 50 * 60 * 1000).toISOString(),
      updated_at: new Date(now - 50 * 60 * 1000).toISOString(),
    },
    {
      id: "33333333-3333-4333-8333-333333333303",
      restaurant_id: "11111111-1111-4111-8111-111111111102",
      restaurant_name: "Ballygunge Spice House",
      restaurant_address: "6 Ballygunge Place, Kolkata 700019",
      restaurant_contact: "9876543211",
      food_name: "Steamed Rice & Dal Tadka",
      quantity: "50 portions",
      description:
        "Hot lunch surplus ready for immediate pickup at the side service gate.",
      expiry_time: new Date(now + 6 * 3600 * 1000).toISOString(),
      address: "6 Ballygunge Place, Kolkata 700019",
      latitude: 22.5269,
      longitude: 88.3659,
      status: "available",
      claimed_by: null,
      image_url: "/assets/dal-rice.jpg",
      created_at: new Date(now - 20 * 60 * 1000).toISOString(),
      updated_at: new Date(now - 20 * 60 * 1000).toISOString(),
    },
    {
      id: "33333333-3333-4333-8333-333333333304",
      restaurant_id: "11111111-1111-4111-8111-111111111101",
      restaurant_name: "The Majestic Kitchen",
      restaurant_address: "Sector V, Salt Lake, Kolkata 700091",
      restaurant_contact: "9876543210",
      food_name: "Assorted Bakery & Sandwiches",
      quantity: "25 packs",
      description: "Individually wrapped whole-wheat sandwiches and croissants.",
      expiry_time: new Date(now + 3 * 3600 * 1000).toISOString(),
      address: "Sector V, Salt Lake, Kolkata 700091",
      latitude: 22.5735,
      longitude: 88.4331,
      status: "claimed",
      claimed_by: "22222222-2222-4222-8222-222222222201",
      image_url: "/assets/waste.jpg",
      claimed_at: new Date(now - 25 * 60 * 1000).toISOString(),
      created_at: new Date(now - 90 * 60 * 1000).toISOString(),
      updated_at: new Date(now - 25 * 60 * 1000).toISOString(),
    },
    {
      id: "33333333-3333-4333-8333-333333333305",
      restaurant_id: "11111111-1111-4111-8111-111111111102",
      restaurant_name: "Ballygunge Spice House",
      restaurant_address: "6 Ballygunge Place, Kolkata 700019",
      restaurant_contact: "9876543211",
      food_name: "Mixed Fruit & Breakfast Boxes",
      quantity: "40 boxes",
      description:
        "Morning buffet surplus collected and distributed to shelter homes.",
      expiry_time: new Date(now + 2 * 3600 * 1000).toISOString(),
      address: "6 Ballygunge Place, Kolkata 700019",
      latitude: 22.5269,
      longitude: 88.3659,
      status: "collected",
      claimed_by: "22222222-2222-4222-8222-222222222201",
      image_url: "/assets/food.jpg",
      claimed_at: new Date(now - 120 * 60 * 1000).toISOString(),
      collected_at: new Date(now - 45 * 60 * 1000).toISOString(),
      created_at: new Date(now - 180 * 60 * 1000).toISOString(),
      updated_at: new Date(now - 45 * 60 * 1000).toISOString(),
    },
  ];
}

export function createInitialNotifications(): NotificationItem[] {
  const now = Date.now();
  return [
    {
      id: "44444444-4444-4444-8444-444444444401",
      user_id: "11111111-1111-4111-8111-111111111101",
      food_post_id: "33333333-3333-4333-8333-333333333304",
      type: "food_claimed",
      title: "Your food donation was claimed",
      message:
        '"Assorted Bakery & Sandwiches" was claimed by HopeBridge Foundation.',
      email_subject: "Your food donation was claimed",
      email_preview_html: null,
      is_read: false,
      created_at: new Date(now - 25 * 60 * 1000).toISOString(),
    },
    {
      id: "44444444-4444-4444-8444-444444444402",
      user_id: "22222222-2222-4222-8222-222222222201",
      food_post_id: "33333333-3333-4333-8333-333333333304",
      type: "food_claimed",
      title: "Food claimed successfully",
      message:
        'You claimed "Assorted Bakery & Sandwiches" from The Majestic Kitchen. Ready for pickup.',
      email_subject: "Food Claimed Successfully",
      email_preview_html: null,
      is_read: false,
      created_at: new Date(now - 25 * 60 * 1000).toISOString(),
    },
  ];
}

/**
 * In-memory fallback store used ONLY when Supabase env vars are not yet configured.
 * Allows judges to run `npm run dev` immediately without external keys.
 */
interface MemoryStore {
  users: DemoUser[];
  foodPosts: FoodPost[];
  notifications: NotificationItem[];
}

const globalForDemo = globalThis as unknown as { __foodhelpDemoStore?: MemoryStore };

export function getMemoryDemoStore(): MemoryStore {
  if (!globalForDemo.__foodhelpDemoStore) {
    globalForDemo.__foodhelpDemoStore = {
      users: structuredClone(DEMO_USERS_SEED),
      foodPosts: createInitialFoodPosts(),
      notifications: createInitialNotifications(),
    };
  }
  return globalForDemo.__foodhelpDemoStore;
}

export function resetMemoryDemoStore(): MemoryStore {
  globalForDemo.__foodhelpDemoStore = {
    users: structuredClone(DEMO_USERS_SEED),
    foodPosts: createInitialFoodPosts(),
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
