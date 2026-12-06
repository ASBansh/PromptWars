# Roomie — Flatmate & Shared Accommodation Discovery (India)

Roomie is a compatibility-first PropTech web application built for the Indian shared-living market. It helps adults (18+) find compatible flatmates, discover shared accommodation, and coordinate housing across major Indian cities (Bengaluru, Mumbai, Pune, Delhi NCR, Hyderabad, Kolkata, and Chennai).

> **Repository Context**: Developed inside the `PromptWars` workspace (`main` branch preserved).

---

## Product Objective

Renting a shared apartment in India typically relies on fragmented social-media posts or unvetted broker listings with little clarity around daily living habits. Roomie pairs transparent INR rental details with a **deterministic lifestyle compatibility engine** across three core user journeys:

1. **I have a flat, need a flatmate** — Publish a room listing with rent, security deposit, furnishing, amenities, and house rules.
2. **I need a flat with an existing flatmate** — Browse open rooms in occupied apartments and evaluate lifestyle alignment with current residents.
3. **Let's find a flat together** — Match with compatible prospective flatmates by budget, locality, and daily routine before house-hunting together.

---

## Main Features

- **Public Landing Experience (`/`)**: Product narrative, three user journeys, transparent compatibility breakdown, featured demo listings, and 18+ trust & safety charter.
- **Authentication (`/login`, `/signup`)**: Email/password validation via Zod, password visibility toggles, 18+ eligibility confirmation, Supabase Auth integration, and an explicit local **Development / Demo Mode** fallback when credentials are absent.
- **3-Step Onboarding (`/onboarding`)**: Collects basic profile (18+ confirmation, optional avatar), INR budget & locality preferences, and optional lifestyle habits (cleanliness, sleep schedule, food, social energy, smoking, work/study routine, guest policy).
- **Personalized Dashboard (`/dashboard`)**: Profile completion meter, top compatibility-ranked flatmates, city-prioritized homes, quick journey cards, recent activity, and city search shortcuts.
- **Deterministic Compatibility Engine (`src/lib/matching/compatibility.ts`)**: Weighted 0–100 score (`Budget 25%`, `Lifestyle 25%`, `Location 20%`, `Cleanliness & Routine 15%`, `Accommodation 15%`), highlighting shared preferences and potential differences with zero protected attributes.
- **Flatmate & Property Discovery (`/flatmates`, `/properties`, `/properties/create`)**: Multi-criteria filtering, detail modals, bookmarking, and validated room publishing.
- **Connections (`/matches`) & Profile (`/profile`)**: Manage incoming, sent, and accepted introductions; edit preferences and manage published listings.
- **AI Search Assistant (`/assistant`, `/api/assistant`)**: Server-side Google Gemini integration (`@google/genai`) that extracts structured search criteria from natural language and queries only real in-app data, with an automatic deterministic filter fallback when `GEMINI_API_KEY` is unset.

---

## Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Validation & Testing**: Zod, Vitest
- **Backend & Database**: Next.js Route Handlers, Supabase (`@supabase/supabase-js`, `@supabase/ssr`) with PostgreSQL Row Level Security (RLS)
- **AI**: Google Gemini API (`@google/genai`, server-side only)
- **Deployment Target**: Vercel-compatible Next.js architecture

---

## Folder Structure

```text
PromptWars/
├── public/images/properties/   # Local architectural SVG illustrations for demo listings
├── src/
│   ├── app/                    # App Router pages & API routes (/api/assistant, /api/health)
│   ├── components/             # Reusable UI primitives, layout, navigation, cards, providers
│   ├── config/                 # Design tokens and Indian market constants
│   ├── lib/
│   │   ├── ai/                 # Modular Gemini service + deterministic query extractor
│   │   ├── matching/           # Deterministic compatibility engine + unit tests
│   │   ├── supabase/           # Browser/server Supabase clients & configuration guards
│   │   ├── utils/              # Class merging & INR/date formatters
│   │   └── validations/        # Zod schemas + unit tests
│   └── types/                  # Shared TypeScript domain interfaces
├── supabase/migrations/        # PostgreSQL schema & Row Level Security policies
├── .env.example                # Environment variable placeholders
├── DEVELOPMENT_STATUS.md       # Phase 1 completion & integration checklist
└── package.json
```

---

## Installation & Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variable setup

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Variables in `.env.example`:

- `NEXT_PUBLIC_APP_URL` — Base URL (default `http://localhost:3000`)
- `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Your Supabase anon/public key
- `SUPABASE_SERVICE_ROLE_KEY` — Optional server-only key (never expose in client code)
- `GEMINI_API_KEY` — Server-side Google Gemini API key
- `GEMINI_MODEL` — Configurable Gemini model name (default `gemini-2.5-flash`)

> **Running without credentials**: If Supabase and/or Gemini keys are left blank, Roomie runs honestly in clearly labelled **Development / Demo Mode** using sample data and deterministic search filtering.

### 3. Supabase setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Run the SQL migration in `supabase/migrations/0001_initial_schema.sql` via the Supabase SQL Editor (or `supabase db push`).
   This creates `profiles`, `user_preferences`, `properties`, `property_images`, `connection_requests`, `saved_properties`, indexes, `updated_at` triggers, the `property-images` storage bucket, and Row Level Security policies.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local`.

### 4. Gemini API configuration

1. Create an API key in Google AI Studio.
2. Add `GEMINI_API_KEY=<your-key>` (and optionally `GEMINI_MODEL=gemini-2.5-flash`) to `.env.local`.
3. All Gemini calls execute exclusively inside `/api/assistant` on the server.

### 5. Run the development server

```bash
npm run dev
```

Open `http://localhost:3000`.

---

## Quality Checks, Build & Deployment

```bash
npm run typecheck   # TypeScript verification
npm run lint        # ESLint checks
npm run test        # Vitest unit tests (compatibility, schemas, assistant extraction)
npm run build       # Production Next.js build
npm run start       # Serve production build locally
```

### Deploying to Vercel

1. Import the repository into Vercel.
2. Configure the environment variables from `.env.example` in Vercel Project Settings.
3. Ensure `supabase/migrations/0001_initial_schema.sql` has been applied to your production Supabase database.
4. Deploy with the default Next.js build command (`npm run build`).
