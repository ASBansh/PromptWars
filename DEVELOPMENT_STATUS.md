# Roomie — Development Status (Phase 1 & Phase 2)

## Phase 1 Baseline (Preserved)

- Next.js 16 App Router + TypeScript + Tailwind CSS v4 architecture, warm ivory/forest-green design system, and reusable UI primitives.
- Authentication (`/login`, `/signup`), 3-step onboarding (`/onboarding`), dashboard (`/dashboard`), flatmate discovery (`/flatmates`), property discovery & creation (`/properties`, `/properties/create`), profile (`/profile`), connections (`/matches`), AI assistant (`/assistant`, `/api/assistant`), legal pages (`/privacy`, `/terms`), and `supabase/migrations/0001_initial_schema.sql`.

## Phase 2 Completed Improvements

- **Functional Audit & Interaction Fixes**:
  - Added reusable `PropertyDetailModal` with multi-image gallery navigation across Landing (`/`), Dashboard (`/dashboard`), Explore Homes (`/properties`), and AI Assistant (`/assistant`).
  - Added deep-linking (`?propertyId=`, `?saved=1`, `?edit=`) and Escape-key / backdrop dismissal across all modals.
  - Fixed Demo Mode stale-closure state overwrites in `RoomieProvider` using functional state updates.
  - Prevented duplicate or self-connection requests and added pending sent-request cancellation on `/matches`.
  - Added Chennai illustration (`public/images/properties/flat-chennai.svg`) and updated footer city coverage.
- **Supabase Integration & Schema (`0002_messaging_and_safety.sql` & `src/proxy.ts`)**:
  - Added Next.js 16 `src/proxy.ts` for SSR Supabase session cookie refresh.
  - Updated `RoomieProvider` to fetch owner-owned `paused`/`filled` listings, resolve connection participant names and property titles, support listing edits/status toggles, and avoid leaking demo defaults into new Supabase user profiles.
  - Hardened `/api/assistant` so live Supabase mode strictly queries live PostgreSQL records rather than falling back to demo records on an empty database, and fixed `user_preferences` matching via `.in("user_id", profileIds)`.
  - Preserved `0001_initial_schema.sql` untouched and added `0002_messaging_and_safety.sql` with `messages`, `user_blocks`, `user_reports`, `has_active_block` RLS helper, `show_workplace`, participant profile RLS policy, and Realtime publication setup.
- **Matching, Marketplace & AI Assistant**:
  - Refined `calculateCompatibility` (maintaining `25/20/25/15/15` weights) to normalize missing optional fields against a neutral baseline, generate a clear human-readable `summary`, and avoid over-scoring sparse profiles.
  - Enhanced `/properties` with min/max INR filters, Saved-only toggle, sorting (`newest`, `rent_asc`, `rent_desc`), and full listing editing/status changes via `/properties/create?edit=<id>`.
  - Fixed deterministic AI filter bugs (`semi-furnished`/`unfurnished` vs `furnished`, `non-veg` vs `veg`), added locality + city-alias inference, budget range extraction, accommodation type & move-in timing extraction, and excluded paused/filled listings.
- **Accepted-Connection Messaging (`/messages`) & Safety/Trust**:
  - Implemented `/messages` with conversation list, chronological message history, timestamps, read receipts, unread badges in `Navbar`, and Supabase Realtime subscription (plus local Demo Mode seeded thread).
  - Enforced accepted-connection-only access and block checks both in UI and PostgreSQL RLS.
  - Added `ReportBlockModal` across `/flatmates`, `/properties`, `/matches`, and `/messages`, plus `isDiscoverable` and `showWorkplace` privacy controls and avatar editing on `/profile`.

## External Integrations Status (Credential-Dependent)

- **Live Supabase Auth, PostgreSQL, Storage & Realtime**: Code paths and SQL migrations (`0001` & `0002`) are implemented, but live multi-user persistence, Realtime chat delivery, and Storage uploads require `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.
- **Live Google Gemini Extraction**: Server-side `@google/genai` extraction in `/api/assistant` requires `GEMINI_API_KEY` in `.env.local`. Without it, Roomie clearly displays the setup notice and runs deterministic filter extraction against in-app records.
- **External Identity / Property Verification**: No external Aadhaar/KYC or physical inspection APIs are connected; all labels remain truthful (`Demo Listing`, `Demo Profile`, `Community Listing`, `18+ Self-Confirmed`).
