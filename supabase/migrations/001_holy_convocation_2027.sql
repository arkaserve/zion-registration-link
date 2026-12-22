-- Migration: Holy Convocation 2027 registrations
-- Run this in your Supabase SQL editor or via `supabase db push`.

create table if not exists public.hc2027_registrations (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),

  -- Registrant details
  full_name        text not null,
  email            text not null,
  phone            text not null,          -- includes country code, e.g. +1-555-555-5555
  address_line1    text not null,
  address_line2    text,
  city             text not null,
  state_province   text not null,
  postal_code      text not null,
  country          text not null,

  -- Attendance
  arrival_date     date not null,
  departure_date   date not null,
  attendee_count   integer not null check (attendee_count >= 1),

  -- Transportation
  needs_transport  boolean not null default false,
  pickup_details   text,                   -- required when needs_transport = true

  -- Special needs (optional free-text)
  accessibility_needs text,
  dietary_needs    text,
  other_needs      text,

  -- Comments
  comments         text,

  -- Consent (separate, opt-in only — never pre-checked)
  consent_email    boolean not null default false,
  consent_sms      boolean not null default false,

  -- Status for organizer follow-up
  status           text not null default 'pending'
                   check (status in ('pending', 'confirmed', 'waitlisted', 'cancelled')),

  -- Duplicate-submit guard: one registration per email
  constraint hc2027_unique_email unique (email)
);

-- Index for organiser queries by date range
create index if not exists hc2027_arrival_idx   on public.hc2027_registrations (arrival_date);
create index if not exists hc2027_departure_idx on public.hc2027_registrations (departure_date);
create index if not exists hc2027_status_idx    on public.hc2027_registrations (status);

-- ─── Row-Level Security ──────────────────────────────────────────────────────
-- Public (anon) can INSERT but never SELECT / UPDATE / DELETE.
-- Only the service-role key (used by admin API routes) can read all rows.

alter table public.hc2027_registrations enable row level security;

-- Allow anonymous visitors to register
create policy "anon_insert" on public.hc2027_registrations
  for insert
  to anon
  with check (true);

-- Service role reads all rows (used by /api/admin/report endpoint)
-- No explicit policy needed: service role bypasses RLS by default.

-- Registered users cannot query the table (no authenticated SELECT policy)
-- This ensures attendee data is never exposed through the browser Supabase client.
