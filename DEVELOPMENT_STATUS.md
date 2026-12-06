# Roomie — Phase 1 Development Status

## Completed Features

- **Design System & Foundation**:
  - Next.js App Router + TypeScript + Tailwind CSS v4 configured inside `PromptWars`.
  - Reusable design tokens (`src/config/design-tokens.ts`) and UI primitives (`Button`, `Card`, `Badge`, `Input`, `Select`, `Textarea`, `LoadingState`, `EmptyState`, `ErrorBanner`, `DemoModeBanner`).
  - Responsive sticky navigation bar (`Navbar`) and footer (`Footer`), plus `ProtectedGate` route guard.
- **Application Routes**:
  - `/` — Public landing page with 3 user journeys, compatibility overview, featured demo homes, and 18+ safety charter.
  - `/login` & `/signup` — Validated email/password forms, password visibility toggle, 18+ confirmation, Supabase auth integration, and honest Demo Mode entry.
  - `/onboarding` — 3-step onboarding with skippable optional fields, INR budget ranges, locality chips, avatar preview, and 18+ confirmation.
  - `/dashboard` — Personalized welcome, profile completion indicator, compatibility-ranked flatmates, recommended homes, recent activity, and city shortcuts.
  - `/flatmates` — Filterable flatmate discovery, detailed compatibility modal, and introduction request form.
  - `/properties` & `/properties/create` — Filterable shared-home discovery, property detail modal, bookmarking, and validated listing creation.
  - `/profile` — Profile/preference editor and personal listing management.
  - `/matches` — Incoming (accept/reject), sent, and accepted connection management.
  - `/assistant` & `/api/assistant` — Natural-language search assistant with server-side Gemini extraction and deterministic fallback.
  - `/privacy` & `/terms` — Privacy overview and 18+ safety charter.
- **Core Logic & Database**:
  - Deterministic compatibility scoring (`src/lib/matching/compatibility.ts`) with exact weights (`25/20/25/15/15`), graceful missing-field handling, and unit tests.
  - Supabase SQL schema & RLS migration (`supabase/migrations/0001_initial_schema.sql`).
  - `.gitignore`, `.env.example`, and `README.md`.

## Incomplete External Integrations (Credential-Dependent)

- **Live Supabase Auth, PostgreSQL & Storage**: Code paths and migrations are implemented, but live authentication, persistence across devices, and Storage image uploads require valid `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` values in `.env.local`.
- **Live Google Gemini Extraction**: Server-side `@google/genai` extraction in `/api/assistant` requires `GEMINI_API_KEY` in `.env.local`. When omitted, the assistant automatically displays a setup notice and executes deterministic keyword/budget/city filtering against in-app records.

## Known Limitations & Phase 2 Scope

- **Direct Messaging**: Phase 1 covers connection requests (`pending`, `accepted`, `rejected`); real-time 1:1 chat between accepted connections is deferred to Phase 2.
- **Demo Mode Persistence**: Without Supabase credentials, user edits, new listings, and connection actions persist in browser `localStorage` (`roomie_demo_state_v1`) rather than a shared multi-user database.
- **Identity / Property Verification**: No external Aadhaar/KYC or physical property inspection APIs are connected in Phase 1; demo listings are explicitly marked as sample entries.
