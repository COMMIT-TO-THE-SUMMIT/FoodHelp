export type UserRole = "restaurant" | "ngo";

export type FoodStatus = "available" | "claimed" | "collected" | "expired";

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

export interface FoodPost {
  id: string;
  restaurant_id: string;
  restaurant_name?: string;
  restaurant_address?: string;
  restaurant_contact?: string;
  food_name: string;
  quantity: string;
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
