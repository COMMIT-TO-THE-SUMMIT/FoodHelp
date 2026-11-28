-- FoodHelp PostgreSQL schema (Demo Mode + Food Safety Tags + Intent Claim -> Quantity Collect).

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;

-- ------------------------------------------------------------------------------
-- 1. Users (Restaurants & NGOs). Demo Mode omits password/auth columns.
-- ------------------------------------------------------------------------------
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
-- 2. Food Posts Table (Split Quantities + Safety & Dietary Tagging)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.food_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  food_name TEXT NOT NULL,
  total_quantity INTEGER NOT NULL CHECK (total_quantity > 0),
  remaining_quantity INTEGER NOT NULL CHECK (remaining_quantity >= 0),
  dietary_type TEXT NOT NULL DEFAULT 'Pure Veg' CHECK (dietary_type IN ('Pure Veg', 'Non-Veg', 'Vegan', 'Halal')),
  storage_type TEXT NOT NULL DEFAULT 'Hot' CHECK (storage_type IN ('Hot', 'Refrigerated', 'Room Temp')),
  allergens TEXT[] NOT NULL DEFAULT '{}',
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

-- Ensure legacy tables created before this migration are upgraded idempotently
ALTER TABLE public.food_posts
  ADD COLUMN IF NOT EXISTS total_quantity INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS remaining_quantity INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS dietary_type TEXT NOT NULL DEFAULT 'Pure Veg',
  ADD COLUMN IF NOT EXISTS storage_type TEXT NOT NULL DEFAULT 'Hot',
  ADD COLUMN IF NOT EXISTS allergens TEXT[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'food_posts' AND column_name = 'quantity'
  ) THEN
    ALTER TABLE public.food_posts DROP COLUMN quantity;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_food_posts_status ON public.food_posts (status);
CREATE INDEX IF NOT EXISTS idx_food_posts_restaurant_id ON public.food_posts (restaurant_id);
CREATE INDEX IF NOT EXISTS idx_food_posts_claimed_by ON public.food_posts (claimed_by);
CREATE INDEX IF NOT EXISTS idx_food_posts_expiry_time ON public.food_posts (expiry_time);
CREATE INDEX IF NOT EXISTS idx_food_posts_dietary_type ON public.food_posts (dietary_type);
CREATE INDEX IF NOT EXISTS idx_food_posts_storage_type ON public.food_posts (storage_type);
CREATE INDEX IF NOT EXISTS idx_food_posts_location ON public.food_posts USING GIST (location);

-- ------------------------------------------------------------------------------
-- 3. Food Claims Table (Pending Pickup Intent -> Confirmed Collected Quantity)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.food_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  food_post_id UUID NOT NULL REFERENCES public.food_posts(id) ON DELETE CASCADE,
  ngo_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  claimed_quantity INTEGER NOT NULL DEFAULT 0 CHECK (claimed_quantity >= 0),
  status TEXT NOT NULL DEFAULT 'claimed' CHECK (status IN ('claimed', 'collected', 'expired')),
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  collected_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_food_claims_food_post_id ON public.food_claims (food_post_id);
CREATE INDEX IF NOT EXISTS idx_food_claims_ngo_id ON public.food_claims (ngo_id);
CREATE INDEX IF NOT EXISTS idx_food_claims_status ON public.food_claims (status);

-- ------------------------------------------------------------------------------
-- 4. Notifications Table (In-App + Simulated Email Preview)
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
-- 5. Triggers: Sync Geography Point & updated_at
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
-- 6. PostGIS RPC: Find Nearby Available Food Posts (with Dietary & Storage Filters)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.nearby_food_posts(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION);
DROP FUNCTION IF EXISTS public.nearby_food_posts(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.nearby_food_posts(
  ngo_lat DOUBLE PRECISION,
  ngo_lng DOUBLE PRECISION,
  radius_km DOUBLE PRECISION DEFAULT 5,
  p_dietary_type TEXT DEFAULT NULL,
  p_storage_type TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  restaurant_id UUID,
  restaurant_name TEXT,
  restaurant_address TEXT,
  restaurant_contact TEXT,
  food_name TEXT,
  total_quantity INTEGER,
  remaining_quantity INTEGER,
  dietary_type TEXT,
  storage_type TEXT,
  allergens TEXT[],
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
    fp.total_quantity,
    fp.remaining_quantity,
    fp.dietary_type,
    fp.storage_type,
    fp.allergens,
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
    AND fp.remaining_quantity > 0
    AND fp.expiry_time > NOW()
    AND ST_DWithin(fp.location, origin, radius_km * 1000.0)
    AND (p_dietary_type IS NULL OR fp.dietary_type = p_dietary_type)
    AND (p_storage_type IS NULL OR fp.storage_type = p_storage_type)
  ORDER BY distance_km ASC, fp.created_at DESC;
END;
$$ LANGUAGE plpgsql STABLE;

-- ------------------------------------------------------------------------------
-- 7A. Atomic Claim Pickup Intent RPC (Step A: Reserve Intent Without Subtracting Qty)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.claim_food_portion(UUID, UUID, INTEGER);
DROP FUNCTION IF EXISTS public.claim_food_portion(UUID, UUID);

CREATE OR REPLACE FUNCTION public.claim_food_portion(
  p_food_id UUID,
  p_ngo_id UUID
)
RETURNS TABLE (
  outcome TEXT,
  claim_id UUID,
  food_post_id UUID,
  ngo_id UUID,
  claimed_quantity INTEGER,
  claim_status TEXT,
  claimed_at TIMESTAMPTZ,
  remaining_quantity INTEGER,
  post_status TEXT
) AS $$
DECLARE
  v_post public.food_posts%ROWTYPE;
  v_claim public.food_claims%ROWTYPE;
BEGIN
  SELECT * INTO v_post
  FROM public.food_posts
  WHERE id = p_food_id
  FOR UPDATE;

  IF NOT FOUND OR v_post.status <> 'available' OR v_post.expiry_time <= NOW() OR v_post.remaining_quantity <= 0 THEN
    RETURN QUERY
    SELECT 'unavailable'::TEXT, NULL::UUID, p_food_id, p_ngo_id, 0, NULL::TEXT, NULL::TIMESTAMPTZ, COALESCE(v_post.remaining_quantity, 0), v_post.status;
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.food_claims fc
    WHERE fc.food_post_id = p_food_id
      AND fc.ngo_id = p_ngo_id
      AND fc.status = 'claimed'
  ) THEN
    RETURN QUERY
    SELECT 'duplicate'::TEXT, NULL::UUID, p_food_id, p_ngo_id, 0, NULL::TEXT, NULL::TIMESTAMPTZ, v_post.remaining_quantity, v_post.status;
    RETURN;
  END IF;

  INSERT INTO public.food_claims (
    food_post_id,
    ngo_id,
    claimed_quantity,
    status,
    claimed_at
  )
  VALUES (
    p_food_id,
    p_ngo_id,
    0,
    'claimed',
    NOW()
  )
  RETURNING * INTO v_claim;

  RETURN QUERY
  SELECT
    'ok'::TEXT,
    v_claim.id,
    v_claim.food_post_id,
    v_claim.ngo_id,
    v_claim.claimed_quantity,
    v_claim.status,
    v_claim.claimed_at,
    v_post.remaining_quantity,
    v_post.status;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 7B. Atomic Collect Portion RPC (Step B: Subtract Confirmed Collected Quantity)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.collect_food_portion(UUID, UUID, UUID, INTEGER);

CREATE OR REPLACE FUNCTION public.collect_food_portion(
  p_claim_id UUID,
  p_food_id UUID,
  p_ngo_id UUID,
  p_quantity INTEGER
)
RETURNS TABLE (
  claim_id UUID,
  food_post_id UUID,
  ngo_id UUID,
  claimed_quantity INTEGER,
  claim_status TEXT,
  claimed_at TIMESTAMPTZ,
  collected_at TIMESTAMPTZ,
  remaining_quantity INTEGER,
  post_status TEXT
) AS $$
DECLARE
  v_post public.food_posts%ROWTYPE;
  v_claim public.food_claims%ROWTYPE;
  v_new_remaining INTEGER;
  v_new_status TEXT;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RETURN;
  END IF;

  SELECT * INTO v_post
  FROM public.food_posts
  WHERE id = p_food_id
  FOR UPDATE;

  IF NOT FOUND OR v_post.status <> 'available' OR v_post.expiry_time <= v_now OR v_post.remaining_quantity < p_quantity THEN
    RETURN;
  END IF;

  SELECT * INTO v_claim
  FROM public.food_claims fc
  WHERE fc.id = p_claim_id
    AND fc.food_post_id = p_food_id
    AND fc.ngo_id = p_ngo_id
    AND fc.status = 'claimed'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_new_remaining := v_post.remaining_quantity - p_quantity;
  v_new_status := CASE WHEN v_new_remaining = 0 THEN 'collected' ELSE 'available' END;

  UPDATE public.food_claims
  SET
    claimed_quantity = p_quantity,
    status = 'collected',
    collected_at = v_now
  WHERE id = p_claim_id
  RETURNING * INTO v_claim;

  UPDATE public.food_posts
  SET
    remaining_quantity = v_new_remaining,
    status = v_new_status,
    collected_at = CASE WHEN v_new_remaining = 0 THEN v_now ELSE v_post.collected_at END,
    updated_at = v_now
  WHERE id = p_food_id;

  IF v_new_remaining = 0 THEN
    UPDATE public.food_claims
    SET status = 'expired'
    WHERE food_post_id = p_food_id
      AND status = 'claimed'
      AND id <> p_claim_id;
  END IF;

  RETURN QUERY
  SELECT
    v_claim.id,
    v_claim.food_post_id,
    v_claim.ngo_id,
    v_claim.claimed_quantity,
    v_claim.status,
    v_claim.claimed_at,
    v_claim.collected_at,
    v_new_remaining,
    v_new_status;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 7C. Sync Expired Food Posts RPC (Uses DB Server NOW() Clock)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.sync_expired_food_posts();

CREATE OR REPLACE FUNCTION public.sync_expired_food_posts()
RETURNS void AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_expired_ids UUID[];
BEGIN
  WITH updated_posts AS (
    UPDATE public.food_posts
    SET status = 'expired', expired_at = v_now, updated_at = v_now
    WHERE status IN ('available', 'claimed')
      AND expiry_time <= v_now
    RETURNING id
  )
  SELECT ARRAY_AGG(id) INTO v_expired_ids FROM updated_posts;

  IF v_expired_ids IS NOT NULL AND array_length(v_expired_ids, 1) > 0 THEN
    UPDATE public.food_claims
    SET status = 'expired'
    WHERE food_post_id = ANY(v_expired_ids)
      AND status = 'claimed';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 8. Grants & Row Level Security (Demo Mode)
-- ------------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.users, public.food_posts, public.food_claims, public.notifications TO anon, authenticated;
GRANT ALL ON public.users, public.food_posts, public.food_claims, public.notifications TO service_role;
GRANT EXECUTE ON FUNCTION public.nearby_food_posts(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.claim_food_portion(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.collect_food_portion(UUID, UUID, UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.sync_expired_food_posts() TO service_role;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Demo public read users" ON public.users;
CREATE POLICY "Demo public read users"
  ON public.users FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Demo public read food_posts" ON public.food_posts;
CREATE POLICY "Demo public read food_posts"
  ON public.food_posts FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Demo public read food_claims" ON public.food_claims;
CREATE POLICY "Demo public read food_claims"
  ON public.food_claims FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Demo public read notifications" ON public.notifications;
CREATE POLICY "Demo public read notifications"
  ON public.notifications FOR SELECT
  USING (true);

-- ------------------------------------------------------------------------------
-- 9. Supabase Storage Buckets (food-images & avatars)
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
-- 10. Enable Supabase Realtime & Reload PostgREST Schema Cache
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
    WHERE pubname = 'supabase_realtime' AND tablename = 'food_claims'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.food_claims;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
