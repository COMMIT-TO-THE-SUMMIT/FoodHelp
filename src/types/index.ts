export type UserRole = "restaurant" | "ngo";

export type FoodStatus = "available" | "claimed" | "collected" | "expired";

export type ClaimStatus = "claimed" | "collected" | "expired";

export type DietaryType = "Pure Veg" | "Non-Veg" | "Vegan" | "Halal";

export type StorageType = "Hot" | "Refrigerated" | "Room Temp";

export type AllergenType = "Nuts" | "Dairy" | "Gluten" | "Soy" | "Eggs";

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  address: string;
  contact_info: string;
  avatar_url: string | null;
  avatar_path?: string | null;
  latitude: number;
  longitude: number;
  is_demo?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface FoodClaim {
  id: string;
  food_post_id: string;
  ngo_id: string;
  ngo_name?: string;
  ngo_contact?: string;
  ngo_address?: string;
  claimed_quantity: number;
  status: ClaimStatus;
  claimed_at: string;
  collected_at?: string | null;
}

export interface FoodPost {
  id: string;
  restaurant_id: string;
  restaurant_name?: string;
  restaurant_address?: string;
  restaurant_contact?: string;
  food_name: string;
  total_quantity: number;
  remaining_quantity: number;
  dietary_type: DietaryType;
  storage_type: StorageType;
  allergens: AllergenType[];
  description: string | null;
  expiry_time: string;
  address: string | null;
  latitude: number;
  longitude: number;
  status: FoodStatus;
  claimed_by: string | null;
  image_url: string | null;
  image_path?: string | null;
  claimed_at?: string | null;
  collected_at?: string | null;
  expired_at?: string | null;
  created_at?: string;
  updated_at?: string;
  distance_km?: number;
  claims?: FoodClaim[];
}

export interface ClaimedFoodRecord extends FoodClaim {
  food_post: FoodPost;
}

export type NotificationType =
  | "food_claimed"
  | "food_collected"
  | "food_created"
  | "food_expired";

export interface NotificationItem {
  id: string;
  user_id: string;
  food_post_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  email_subject: string | null;
  email_preview_html: string | null;
  is_read: boolean;
  created_at: string;
}

export interface DietaryBreakdownItem {
  dietaryType: DietaryType;
  meals: number;
  percentage: number;
}

export interface TrendPoint {
  date: string;
  label: string;
  meals: number;
}

export interface PartnerLeaderboardEntry {
  userId: string;
  name: string;
  role: UserRole;
  meals: number;
  pickups: number;
}

export interface ImpactMetricsSummary {
  totalMealsRescued: number;
  foodWeightSavedKg: number;
  co2PreventedKg: number;
  activePartnersCount: number;
  restaurantsCount: number;
  ngosCount: number;
  collectedClaimsCount: number;
  dietaryBreakdown: DietaryBreakdownItem[];
  trend7Days: TrendPoint[];
}

export interface ImpactLedgerRow {
  claimId: string;
  foodPostId: string;
  collectedAt: string;
  foodName: string;
  restaurantId: string;
  restaurantName: string;
  ngoId: string;
  ngoName: string;
  dietaryType: DietaryType;
  storageType: StorageType;
  mealsRescued: number;
  weightSavedKg: number;
  co2PreventedKg: number;
}

export interface ImpactReportResponse {
  platform: ImpactMetricsSummary & {
    topRestaurants: PartnerLeaderboardEntry[];
    topNgos: PartnerLeaderboardEntry[];
  };
  persona: (ImpactMetricsSummary & { user: DemoUser }) | null;
  ledger: ImpactLedgerRow[];
}
