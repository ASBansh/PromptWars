-- Roomie Initial PostgreSQL Schema & Row Level Security (Supabase)
-- Migration: 0001_initial_schema.sql

-- Enable required extensions
create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- 1. PROFILES (public-safe discoverable fields only; private auth email stays in auth.users)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  age integer check (age is null or (age >= 18 and age <= 99)),
  age_confirmed_18_plus boolean not null default false,
  avatar_url text,
  occupation text not null default '',
  company_or_university text,
  preferred_city text not null default 'Bengaluru',
  bio text not null default '' check (char_length(bio) <= 400),
  journey_mode text not null default 'needs_flat_with_flatmate'
    check (journey_mode in ('has_flat_needs_flatmate', 'needs_flat_with_flatmate', 'find_flat_together')),
  is_discoverable boolean not null default true,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_profiles_city on public.profiles (preferred_city);
create index if not exists idx_profiles_discoverable on public.profiles (is_discoverable, onboarding_completed);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Authenticated users can view discoverable adult profiles"
  on public.profiles for select
  to authenticated
  using (is_discoverable = true and age_confirmed_18_plus = true and onboarding_completed = true);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ============================================================================
-- 2. USER PREFERENCES
-- ============================================================================
create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  budget_min_inr integer check (budget_min_inr is null or (budget_min_inr >= 2000 and budget_min_inr <= 250000)),
  budget_max_inr integer check (budget_max_inr is null or (budget_max_inr >= 3000 and budget_max_inr <= 300000)),
  preferred_city text not null default 'Bengaluru',
  preferred_locality text not null default '',
  move_in_date date,
  accommodation_type text check (
    accommodation_type is null or
    accommodation_type in ('private_room', 'shared_room', 'entire_flat_buddy_up', 'studio_pg')
  ),
  cleanliness text check (cleanliness is null or cleanliness in ('structured', 'moderate', 'relaxed')),
  sleep_schedule text check (sleep_schedule is null or sleep_schedule in ('early_bird', 'balanced', 'night_owl')),
  food_preference text check (food_preference is null or food_preference in ('vegetarian', 'eggetarian', 'non_vegetarian', 'flexible')),
  social_lifestyle text check (social_lifestyle is null or social_lifestyle in ('quiet', 'balanced', 'social')),
  smoking_preference text check (smoking_preference is null or smoking_preference in ('non_smoker', 'outside_only', 'smoker_ok')),
  work_routine text check (work_routine is null or work_routine in ('office_hybrid', 'remote_wfh', 'student', 'shift_flexible')),
  guest_preference text check (guest_preference is null or guest_preference in ('rarely', 'occasional', 'frequent_ok')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint chk_budget_range check (
    budget_min_inr is null or budget_max_inr is null or budget_min_inr <= budget_max_inr
  )
);

create index if not exists idx_user_preferences_city_budget
  on public.user_preferences (preferred_city, budget_max_inr);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

create policy "Users can view own preferences"
  on public.user_preferences for select
  using (auth.uid() = user_id);

create policy "Authenticated users can read preferences of discoverable profiles"
  on public.user_preferences for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = user_preferences.user_id
        and p.is_discoverable = true
        and p.age_confirmed_18_plus = true
        and p.onboarding_completed = true
    )
  );

create policy "Users can insert own preferences"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update own preferences"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 3. PROPERTIES
-- ============================================================================
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 8),
  description text not null check (char_length(trim(description)) >= 25),
  city text not null,
  locality text not null,
  monthly_rent_inr integer not null check (monthly_rent_inr >= 2000 and monthly_rent_inr <= 250000),
  security_deposit_inr integer not null default 0 check (security_deposit_inr >= 0 and security_deposit_inr <= 1000000),
  available_rooms integer not null default 1 check (available_rooms >= 1 and available_rooms <= 6),
  total_bedrooms integer not null default 2 check (total_bedrooms >= 1 and total_bedrooms <= 8),
  current_occupants integer not null default 1 check (current_occupants >= 0 and current_occupants <= 10),
  occupancy_summary text not null default '',
  accommodation_type text not null check (
    accommodation_type in ('private_room', 'shared_room', 'entire_flat_buddy_up', 'studio_pg')
  ),
  furnishing text not null check (furnishing in ('fully_furnished', 'semi_furnished', 'unfurnished')),
  amenities text[] not null default '{}',
  house_rules text[] not null default '{}',
  available_from date not null,
  status text not null default 'active' check (status in ('active', 'paused', 'filled')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint chk_rooms_count check (available_rooms <= total_bedrooms)
);

create index if not exists idx_properties_city_status on public.properties (city, status);
create index if not exists idx_properties_rent on public.properties (monthly_rent_inr);
create index if not exists idx_properties_owner on public.properties (owner_id);

drop trigger if exists trg_properties_updated_at on public.properties;
create trigger trg_properties_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

alter table public.properties enable row level security;

create policy "Anyone can view active property listings"
  on public.properties for select
  using (status = 'active' or auth.uid() = owner_id);

create policy "Authenticated users can create their own listings"
  on public.properties for insert
  to authenticated
  with check (auth.uid() = owner_id);

create policy "Owners can update their own listings"
  on public.properties for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Owners can delete their own listings"
  on public.properties for delete
  using (auth.uid() = owner_id);

-- ============================================================================
-- 4. PROPERTY IMAGES
-- ============================================================================
create table if not exists public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  image_url text not null,
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_property_images_property on public.property_images (property_id, sort_order);

alter table public.property_images enable row level security;

create policy "Images inherit parent property visibility"
  on public.property_images for select
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_images.property_id
        and (p.status = 'active' or p.owner_id = auth.uid())
    )
  );

create policy "Property owners can insert property images"
  on public.property_images for insert
  to authenticated
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_images.property_id
        and p.owner_id = auth.uid()
    )
  );

create policy "Property owners can delete property images"
  on public.property_images for delete
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_images.property_id
        and p.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 5. CONNECTION REQUESTS
-- ============================================================================
create table if not exists public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  property_id uuid references public.properties(id) on delete set null,
  message text not null check (char_length(trim(message)) >= 10 and char_length(message) <= 500),
  compatibility_score integer check (compatibility_score is null or (compatibility_score >= 0 and compatibility_score <= 100)),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint chk_no_self_connection check (sender_id <> receiver_id)
);

create index if not exists idx_connection_requests_sender on public.connection_requests (sender_id, status);
create index if not exists idx_connection_requests_receiver on public.connection_requests (receiver_id, status);

drop trigger if exists trg_connection_requests_updated_at on public.connection_requests;
create trigger trg_connection_requests_updated_at
  before update on public.connection_requests
  for each row execute function public.set_updated_at();

alter table public.connection_requests enable row level security;

create policy "Users can view their own sent and received requests"
  on public.connection_requests for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Users can send connection requests as themselves"
  on public.connection_requests for insert
  to authenticated
  with check (auth.uid() = sender_id and sender_id <> receiver_id and status = 'pending');

create policy "Receivers can accept or reject incoming requests"
  on public.connection_requests for update
  to authenticated
  using (auth.uid() = receiver_id)
  with check (auth.uid() = receiver_id and status in ('accepted', 'rejected'));

create policy "Senders can cancel pending requests"
  on public.connection_requests for delete
  to authenticated
  using (auth.uid() = sender_id and status = 'pending');

-- ============================================================================
-- 6. SAVED PROPERTIES
-- ============================================================================
create table if not exists public.saved_properties (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, property_id)
);

create index if not exists idx_saved_properties_user on public.saved_properties (user_id);

alter table public.saved_properties enable row level security;

create policy "Users can view their own saved properties"
  on public.saved_properties for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can save properties"
  on public.saved_properties for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can unsave properties"
  on public.saved_properties for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- STORAGE BUCKET SETUP (Run if Storage is enabled in your Supabase project)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('property-images', 'property-images', true)
on conflict (id) do nothing;

create policy "Public read access for property images"
  on storage.objects for select
  using (bucket_id = 'property-images');

create policy "Authenticated users can upload property images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'property-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Owners can delete their own property images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'property-images' and (storage.foldername(name))[1] = auth.uid()::text);
