# FoodHelp

FoodHelp is a web platform that connects restaurants with surplus food to nearby NGOs for timely pickup and redistribution.

> **Demo Mode Notice:** This repository runs in an unauthenticated **Demo Mode** so reviewers can inspect all workflows directly without creating an account. It does not perform real user authentication or cryptographic authorization. See [Known Limitations and Security Considerations](#known-limitations-and-security-considerations) for details.

---

## Problem Statement

Restaurants and catering kitchens frequently have safe, edible surplus food at the end of service periods, while local NGOs and community kitchens lack real-time visibility into where surplus meals are available before they spoil. FoodHelp coordinates this handoff through location-based discovery, live status tracking, and pickup notifications.

## How It Works

1. **Post Surplus Food:** A restaurant creates a food listing with an image, quantity, description, pickup address, and expiry timestamp.
2. **Discover Nearby Donations:** An NGO opens the map view, sets a search radius in kilometers, and inspects available listings within range.
3. **Claim Donation:** An NGO claims an available listing. The claim operation updates the post atomically (`status: 'available' -> 'claimed'`) so two NGOs cannot claim the same post concurrently.
4. **Notify Both Parties:** Claiming and collecting generate in-app notifications (and an HTML email preview) for both the donor restaurant and the collecting NGO.
5. **Mark Collected & Expire:** Once picked up, the NGO marks the post as `collected`. Uncollected posts past `expiry_time` automatically transition to `expired`.

## Main Features

- **Role & Persona Switcher:** Switch between Restaurant and NGO roles (and between seeded demo organizations) directly from the navigation bar.
- **Restaurant Dashboard (`/restaurantdashboard`):** Create, edit, and delete available food listings with image uploads; track claimed, collected, and expired statuses.
- **NGO Dashboard (`/ngodashboard`):** View claimed and collected food posts and mark claimed pickups as collected.
- **Map View (`/mapview`):** Interactive **Leaflet + OpenStreetMap** map displaying the NGO's location, search radius circle, and available food markers with PostGIS distance calculations (`nearby_food_posts` RPC).
- **Profile Management (`/updateprofile`):** Update organization name, contact number, avatar image, and address (automatically re-geocoded via OpenStreetMap Nominatim).
- **In-App Notifications & Email Previews:** Real-time notification drawer with simulated HTML email previews for claim and collection events.
- **One-Click Demo Reset:** Restore all demo users, food posts, and notifications to their initial seeded state via `POST /api/demo/reset`.

## Technology Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, `lucide-react`, `motion`, `react-hot-toast`
- **Backend:** Next.js Route Handlers (`nodejs` runtime)
- **Database & Geospatial:** Supabase PostgreSQL + PostGIS
- **Storage & Realtime:** Supabase Storage (`food-images`, `avatars`) + Supabase Realtime (`postgres_changes`)
- **Maps & Geocoding:** Leaflet + React Leaflet + OpenStreetMap tiles + Nominatim geocoding
- **Hosting:** Vercel (single unified project)

## Architecture Overview

- **Frontend:** Client components under `src/app/` and `src/components/` subscribe to `DemoContext` for active persona state and use the Supabase browser client (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) for Realtime `postgres_changes` updates. `LeafletMap` is dynamically imported with `ssr: false` on `/mapview`.
- **Backend:** Next.js Route Handlers under `src/app/api/` handle all mutations (creating/updating/deleting posts, atomic claiming/collecting, image uploads, Nominatim geocoding, and demo reset) using the server-only `SUPABASE_SERVICE_ROLE_KEY`.
- **Database:** PostgreSQL triggers keep `location` (`geography(Point, 4326)`) and `updated_at` in sync. `nearby_food_posts(ngo_lat, ngo_lng, radius_km)` filters available, non-expired posts using `ST_DWithin` and sorts by `ST_Distance`.
- **Local Development Fallback:** When `NODE_ENV !== "production"` and Supabase environment variables are unset, `src/lib/demo/dataService.ts` falls back to an in-memory store so `npm run dev` can be tested locally before provisioning Supabase. In production/Vercel (`VERCEL=1` or `NODE_ENV=production`), Supabase is strictly required.

## Project Structure

```text
FoodHelp/
├── public/
│   ├── assets/                        # Static demo images and logo
│   └── favicon.ico
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── cron/expire-foods/     # GET cron endpoint to expire overdue posts
│   │   │   ├── demo/reset/            # POST reset demo database and storage
│   │   │   ├── demo/users/            # GET list demo personas
│   │   │   ├── food/                  # Food CRUD, nearby query, claim, collect
│   │   │   ├── notifications/         # List and mark-read endpoints
│   │   │   └── users/me/              # GET/PATCH active demo profile
│   │   ├── mapview/                   # NGO nearby food discovery map (Leaflet)
│   │   ├── ngodashboard/              # NGO claimed & collected dashboard
│   │   ├── restaurantdashboard/       # Restaurant listings dashboard
│   │   ├── updateprofile/             # Demo profile editor
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── not-found.tsx
│   │   └── page.tsx                   # Landing page
│   ├── components/                    # Reusable UI modals, cards, LeafletMap, navbar, footer
│   ├── context/DemoContext.tsx        # Active demo persona, notifications, reset
│   ├── lib/
│   │   ├── demo/                      # Data service and initial seed definitions
│   │   ├── geocoding/                 # Server-side Nominatim geocoding helper
│   │   ├── notifications/             # Simulated HTML email templates
│   │   ├── supabase/                  # Browser client, admin client, storage helper
│   │   └── format.ts                  # Shared date formatting and image validation
│   └── types/index.ts                 # Shared TypeScript interfaces
├── supabase/migrations/
│   ├── 001_initial_schema.sql         # Tables, PostGIS, triggers, RLS, buckets, Realtime
│   └── 002_seed_demo_data.sql         # Seeded demo users, posts, and notifications
├── .env.example
├── next.config.ts
├── package.json
└── vercel.json
```

## Local Installation & Setup

### Prerequisites
- Node.js 20+ and npm
- A Supabase project (required for persistent storage, Storage buckets, and Realtime)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

| Variable | Scope | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser & Server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser | Supabase anon key for Realtime subscriptions |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Supabase service-role key used by Route Handlers (never expose to browser) |
| `NEXT_PUBLIC_OSM_TILE_URL` | Browser (optional) | Custom OpenStreetMap-compatible tile URL (defaults to `https://tile.openstreetmap.org/{z}/{x}/{y}.png`) |
| `CRON_SECRET` | Server-only (optional) | Bearer token protecting `/api/cron/expire-foods` |

No mapping API keys or billing accounts are required for Leaflet or OpenStreetMap.

### 3. Supabase Database & Migration Setup
1. Open the **SQL Editor** in your Supabase dashboard.
2. Run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) to enable `pgcrypto` and `postgis`, create tables, triggers, `nearby_food_posts` RPC, RLS policies, Storage buckets (`food-images`, `avatars`), and Realtime publications.
3. Run [`supabase/migrations/002_seed_demo_data.sql`](supabase/migrations/002_seed_demo_data.sql) to insert the initial demo restaurants, NGOs, food posts, and notifications.

### 4. Local Development Commands
```bash
npm run dev     # Start Next.js development server on http://localhost:3000
npm run lint    # Run ESLint
npm run build   # Build production bundle
npm run start   # Serve production build locally
```

## Using Demo Mode

- **Switch Roles:** Click **Restaurant** or **NGO** in the top navigation bar to switch personas and view the corresponding workflow.
- **Switch Organizations:** Open the profile avatar menu in the top-right corner to switch between specific demo restaurants or NGOs, or edit the active organization's profile at `/updateprofile`.
- **Test the Full Lifecycle:** Create a food post in `/restaurantdashboard` → switch to **NGO** → open `/mapview` and claim it → open `/ngodashboard` and mark it collected → inspect the bell icon in the navbar to view in-app alerts and simulated HTML email previews.
- **Reset Data:** Click **Reset Demo** in the navigation bar (`POST /api/demo/reset`) to clear uploaded demo images and restore the original seeded dataset.

## Deploying to Vercel

1. Push this repository to GitHub and import it as a single project in Vercel.
2. Add the environment variables from `.env.example` in **Vercel Project Settings → Environment Variables**.
3. Deploy. Both the Next.js frontend and `/api/*` Route Handlers deploy together.
4. Note on [`vercel.json`](vercel.json): The `*/5 * * * *` cron schedule for `/api/cron/expire-foods` requires a Vercel Pro plan. On Vercel Hobby, remove the `crons` entry or adjust its frequency; food expiry is also synchronized on-demand during food list and nearby queries.

## External Service Usage & Attribution

- **OpenStreetMap Tiles:** Map tiles are loaded from `https://tile.openstreetmap.org/{z}/{x}/{y}.png` by default with visible `© OpenStreetMap contributors` attribution. Public OSM tile servers are intended for light/moderate usage and do not guarantee production SLA; configure `NEXT_PUBLIC_OSM_TILE_URL` to use a dedicated tile provider for high-traffic deployments.
- **Nominatim Geocoding:** Address geocoding and reverse geocoding run server-side via `https://nominatim.openstreetmap.org` with an application `User-Agent`, in-memory TTL caching, and a minimum 1.1-second request interval to comply with Nominatim's 1 req/sec public usage policy.

## Known Limitations and Security Considerations

- **No Authentication (Intentional Demo Design):** FoodHelp omits user authentication so reviewers can test all roles immediately. Persona switching in the UI and `userId`/`restaurantId`/`ngoId` parameters in API requests are **not** cryptographically verified.
- **Public Demo Endpoints:** `/api/demo/reset` and food/profile mutation endpoints are publicly accessible in Demo Mode. Before running in a real production environment, you must add user authentication, verify session tokens in every Route Handler, enforce ownership checks on the server, and restrict Supabase RLS policies to authenticated users.
- **Simulated Email Delivery:** Email notifications are rendered and stored as HTML previews in the `notifications` table rather than sent via an external SMTP or transactional email provider.
