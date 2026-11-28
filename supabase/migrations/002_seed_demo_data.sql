-- FoodHelp demo seed data (Kolkata sample restaurants, NGOs, posts, notifications).

TRUNCATE TABLE public.notifications, public.food_posts, public.users RESTART IDENTITY CASCADE;

INSERT INTO public.users (id, name, email, role, address, contact_info, avatar_url, latitude, longitude, is_demo)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'The Majestic Kitchen',
    'majestic.kitchen@foodhelp.demo',
    'restaurant',
    'Sector V, Salt Lake, Kolkata 700091',
    '9876543210',
    '/assets/food.jpg',
    22.5735,
    88.4331,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Ballygunge Spice House',
    'ballygunge.spice@foodhelp.demo',
    'restaurant',
    '6 Ballygunge Place, Kolkata 700019',
    '9876543211',
    '/assets/bp.jpg',
    22.5269,
    88.3659,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222201',
    'HopeBridge Foundation',
    'hopebridge.ngo@foodhelp.demo',
    'ngo',
    'Salt Lake City Centre, Kolkata 700064',
    '9876543220',
    '/assets/goonj.jpg',
    22.5880,
    88.4090,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'Annapurna Care Collective',
    'annapurna.ngo@foodhelp.demo',
    'ngo',
    'Park Street, Kolkata 700016',
    '9876543221',
    '/assets/goonj.jpg',
    22.5535,
    88.3526,
    true
  );

INSERT INTO public.food_posts (
  id, restaurant_id, food_name, quantity, description, expiry_time, address, latitude, longitude, status, claimed_by, image_url, claimed_at, collected_at
)
VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111101',
    'Vegetable Biryani & Raita',
    '35 meals',
    'Freshly prepared aromatic veg biryani packed in hygienic insulated trays.',
    NOW() + INTERVAL '5 hours',
    'Sector V, Salt Lake, Kolkata 700091',
    22.5735,
    88.4331,
    'available',
    NULL,
    '/assets/food.jpg',
    NULL,
    NULL
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111101',
    'Paneer Butter Masala & Naan',
    '20 boxes',
    'Surplus banquet trays kept warm and sealed for same-day distribution.',
    NOW() + INTERVAL '4 hours',
    'New Town Action Area I, Kolkata 700156',
    22.5812,
    88.4589,
    'available',
    NULL,
    '/assets/bp.jpg',
    NULL,
    NULL
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '11111111-1111-4111-8111-111111111102',
    'Steamed Rice & Dal Tadka',
    '50 portions',
    'Hot lunch surplus ready for immediate pickup at the side service gate.',
    NOW() + INTERVAL '6 hours',
    '6 Ballygunge Place, Kolkata 700019',
    22.5269,
    88.3659,
    'available',
    NULL,
    '/assets/dal-rice.jpg',
    NULL,
    NULL
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '11111111-1111-4111-8111-111111111101',
    'Assorted Bakery & Sandwiches',
    '25 packs',
    'Individually wrapped whole-wheat sandwiches and croissants.',
    NOW() + INTERVAL '3 hours',
    'Sector V, Salt Lake, Kolkata 700091',
    22.5735,
    88.4331,
    'claimed',
    '22222222-2222-4222-8222-222222222201',
    '/assets/waste.jpg',
    NOW() - INTERVAL '25 minutes',
    NULL
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    '11111111-1111-4111-8111-111111111102',
    'Mixed Fruit & Breakfast Boxes',
    '40 boxes',
    'Morning buffet surplus collected and distributed to shelter homes.',
    NOW() + INTERVAL '2 hours',
    '6 Ballygunge Place, Kolkata 700019',
    22.5269,
    88.3659,
    'collected',
    '22222222-2222-4222-8222-222222222201',
    '/assets/food.jpg',
    NOW() - INTERVAL '2 hours',
    NOW() - INTERVAL '45 minutes'
  );

INSERT INTO public.notifications (id, user_id, food_post_id, type, title, message, email_subject, is_read)
VALUES
  (
    '44444444-4444-4444-8444-444444444401',
    '11111111-1111-4111-8111-111111111101',
    '33333333-3333-4333-8333-333333333304',
    'food_claimed',
    'Your food donation was claimed',
    '"Assorted Bakery & Sandwiches" was claimed by HopeBridge Foundation.',
    'Your food donation was claimed',
    false
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333304',
    'food_claimed',
    'Food claimed successfully',
    'You claimed "Assorted Bakery & Sandwiches" from The Majestic Kitchen. Ready for pickup.',
    'Food Claimed Successfully',
    false
  );
