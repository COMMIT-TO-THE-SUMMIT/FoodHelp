-- FoodHelp initial PostgreSQL schema (Demo Mode).

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;

-- Users (Restaurants & NGOs). Demo Mode omits password/auth columns.
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('restaurant', 'ngo')),
  address TEXT NOT NULL,
  contact_info TEXT NOT NULL,
  avatar_url TEXT,
  avatar_path TEXT,
  latitude DOUBLE PRECISION NOT NULL DEFAULT 22.5726,
  longitude DOUBLE PRECISION NOT NULL DEFAULT 88.4345,
  location GEOGRAPHY(Point, 4326),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON public.users (role);
CREATE INDEX IF NOT EXISTS idx_users_location ON public.users USING GIST (location);

-- ------------------------------------------------------------------------------
-- 2. Food Posts Table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.food_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  food_name TEXT NOT NULL,
  quantity TEXT NOT NULL DEFAULT 'Not specified',
  description TEXT,
  expiry_time TIMESTAMPTZ NOT NULL,
  address TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  location GEOGRAPHY(Point, 4326),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'claimed', 'collected', 'expired')),
  claimed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  image_url TEXT,
  image_path TEXT,
  claimed_at TIMESTAMPTZ,
  collected_at TIMESTAMPTZ,
  expired_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_food_posts_status ON public.food_posts (status);
CREATE INDEX IF NOT EXISTS idx_food_posts_restaurant_id ON public.food_posts (restaurant_id);
CREATE INDEX IF NOT EXISTS idx_food_posts_claimed_by ON public.food_posts (claimed_by);
CREATE INDEX IF NOT EXISTS idx_food_posts_expiry_time ON public.food_posts (expiry_time);
CREATE INDEX IF NOT EXISTS idx_food_posts_location ON public.food_posts USING GIST (location);

-- ------------------------------------------------------------------------------
-- 3. Notifications Table (In-App + Simulated Email Preview)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  food_post_id UUID REFERENCES public.food_posts(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('food_claimed', 'food_collected', 'food_created', 'food_expired')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  email_subject TEXT,
  email_preview_html TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON public.notifications (user_id, created_at DESC);

-- ------------------------------------------------------------------------------
-- 4. Triggers: Sync Geography Point & updated_at
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_location_and_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_sync_location ON public.users;
CREATE TRIGGER trg_users_sync_location
BEFORE INSERT OR UPDATE ON public.users
FOR EACH ROW EXECUTE FUNCTION public.sync_location_and_timestamp();

DROP TRIGGER IF EXISTS trg_food_posts_sync_location ON public.food_posts;
CREATE TRIGGER trg_food_posts_sync_location
BEFORE INSERT OR UPDATE ON public.food_posts
FOR EACH ROW EXECUTE FUNCTION public.sync_location_and_timestamp();

-- ------------------------------------------------------------------------------
-- 5. PostGIS RPC: Find Nearby Available Food Posts
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.nearby_food_posts(
  ngo_lat DOUBLE PRECISION,
  ngo_lng DOUBLE PRECISION,
  radius_km DOUBLE PRECISION DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  restaurant_id UUID,
  restaurant_name TEXT,
  restaurant_address TEXT,
  restaurant_contact TEXT,
  food_name TEXT,
  quantity TEXT,
  description TEXT,
  expiry_time TIMESTAMPTZ,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  status TEXT,
  claimed_by UUID,
  image_url TEXT,
  image_path TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  distance_km DOUBLE PRECISION
) AS $$
DECLARE
  origin GEOGRAPHY := ST_SetSRID(ST_MakePoint(ngo_lng, ngo_lat), 4326)::geography;
BEGIN
  RETURN QUERY
  SELECT
    fp.id,
    fp.restaurant_id,
    u.name AS restaurant_name,
    u.address AS restaurant_address,
    u.contact_info AS restaurant_contact,
    fp.food_name,
    fp.quantity,
    fp.description,
    fp.expiry_time,
    fp.address,
    fp.latitude,
    fp.longitude,
    fp.status,
    fp.claimed_by,
    fp.image_url,
    fp.image_path,
    fp.created_at,
    fp.updated_at,
    ROUND((ST_Distance(fp.location, origin) / 1000.0)::numeric, 2)::double precision AS distance_km
  FROM public.food_posts fp
  JOIN public.users u ON u.id = fp.restaurant_id
  WHERE fp.status = 'available'
    AND fp.expiry_time > NOW()
    AND ST_DWithin(fp.location, origin, radius_km * 1000.0)
  ORDER BY distance_km ASC, fp.created_at DESC;
END;
$$ LANGUAGE plpgsql STABLE;

-- ------------------------------------------------------------------------------
-- 6. Grants & Row Level Security (Demo Mode)
-- Explicit schema/table/RPC grants ensure service_role and anon access work
-- even when tables are created via SQL Editor rather than Table Editor.
-- Demo Mode allows public read/realtime access via anon key while server
-- Route Handlers perform writes using the service-role key.
-- ------------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.users, public.food_posts, public.notifications TO anon, authenticated;
GRANT ALL ON public.users, public.food_posts, public.notifications TO service_role;
GRANT EXECUTE ON FUNCTION public.nearby_food_posts(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) TO anon, authenticated, service_role;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Demo public read users" ON public.users;
CREATE POLICY "Demo public read users"
  ON public.users FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Demo public read food_posts" ON public.food_posts;
CREATE POLICY "Demo public read food_posts"
  ON public.food_posts FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Demo public read notifications" ON public.notifications;
CREATE POLICY "Demo public read notifications"
  ON public.notifications FOR SELECT
  USING (true);

-- ------------------------------------------------------------------------------
-- 7. Supabase Storage Buckets (food-images & avatars)
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('food-images', 'food-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read food-images" ON storage.objects;
CREATE POLICY "Public read food-images"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('food-images', 'avatars'));

-- ------------------------------------------------------------------------------
-- 8. Enable Supabase Realtime
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'food_posts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.food_posts;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;
