-- ============================================================
-- HC 2027 — Full schema setup (run once in Supabase SQL editor)
-- Combines migrations 001 + 002 + 003 + consent_sms cleanup
-- ============================================================

-- ── 001: Create table ────────────────────────────────────────
create table if not exists public.hc2027_registrations (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),

  full_name        text not null,
  email            text not null,
  phone            text not null,
  address_line1    text not null,
  address_line2    text,
  city             text not null,
  state_province   text not null,
  postal_code      text not null,
  country          text not null,

  arrival_date     date not null,
  departure_date   date not null,
  attendee_count   integer not null check (attendee_count >= 1),

  needs_transport  boolean not null default false,
  pickup_details   text,

  comments         text,

  consent_email    boolean not null default false,

  status           text not null default 'pending'
                   check (status in ('pending', 'confirmed', 'waitlisted', 'cancelled')),

  constraint hc2027_unique_email unique (email)
);

-- ── 002: Capacity tracking columns ──────────────────────────
alter table public.hc2027_registrations
  add column if not exists status_updated_at timestamptz;

-- ── 003: Arrival time ────────────────────────────────────────
alter table public.hc2027_registrations
  add column if not exists arrival_time text;

-- ── Indexes ──────────────────────────────────────────────────
create index if not exists hc2027_arrival_idx   on public.hc2027_registrations (arrival_date);
create index if not exists hc2027_departure_idx on public.hc2027_registrations (departure_date);
create index if not exists hc2027_status_idx    on public.hc2027_registrations (status);
create index if not exists hc2027_waitlist_fifo
  on public.hc2027_registrations (created_at asc)
  where status = 'waitlisted';

-- ── Row-Level Security ───────────────────────────────────────
alter table public.hc2027_registrations enable row level security;

-- Drop old policies if re-running
drop policy if exists "anon_insert" on public.hc2027_registrations;

-- Public visitors can INSERT (register) but never read rows
create policy "anon_insert" on public.hc2027_registrations
  for insert
  to anon
  with check (true);

-- Service role bypasses RLS automatically — no extra policy needed.

-- ── Grants ───────────────────────────────────────────────────
-- (Required when creating via SQL editor; Table Editor grants these automatically)
grant usage on schema public to anon, service_role;
grant all on table public.hc2027_registrations to anon, service_role;
grant all on all sequences in schema public to anon, service_role;

-- Registration type, and the admin's travel, pickup and drop assignments.
ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS registration_type text
    CHECK (registration_type IN ('single', 'family')),
  ADD COLUMN IF NOT EXISTS travel_group text,
  ADD COLUMN IF NOT EXISTS pickup_by text,
  ADD COLUMN IF NOT EXISTS drop_by text;
NOTIFY pgrst, 'reload schema';

-- The cancel link needs this column. The live database already has it; this is for a fresh setup.
ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS cancel_token uuid NOT NULL DEFAULT gen_random_uuid();

-- The website saves registrations from the server, so the public key needs no access.
-- Without this policy, nobody can add rows directly and skip the form's checks and capacity limit.
DROP POLICY IF EXISTS "anon_insert" ON public.hc2027_registrations;

NOTIFY pgrst, 'reload schema';

-- Ride details and the names of children under 15, asked on the registration form.
ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS departure_time    time,
  ADD COLUMN IF NOT EXISTS arrival_airport   text,
  ADD COLUMN IF NOT EXISTS arrival_flight    text,
  ADD COLUMN IF NOT EXISTS departure_airport text,
  ADD COLUMN IF NOT EXISTS departure_flight  text,
  ADD COLUMN IF NOT EXISTS bags              integer,
  ADD COLUMN IF NOT EXISTS car_seats         integer,
  ADD COLUMN IF NOT EXISTS kid_names         text[] NOT NULL DEFAULT '{}';

NOTIFY pgrst, 'reload schema';

-- Hotel chosen by the organiser for each registration.
ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS hotel_name         text,
  ADD COLUMN IF NOT EXISTS hotel_rooms        integer,
  ADD COLUMN IF NOT EXISTS hotel_room_numbers text;

NOTIFY pgrst, 'reload schema';

-- Age and gender of each child under 15, in the same order as kid_names.
ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS kid_ages    integer[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS kid_genders text[]    NOT NULL DEFAULT '{}';

NOTIFY pgrst, 'reload schema';
