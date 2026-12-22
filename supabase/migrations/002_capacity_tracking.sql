-- Migration 002: capacity tracking + status timestamp
-- Run in Supabase SQL editor after migration 001.

ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS status_updated_at timestamptz;

-- Index to find the oldest waitlisted record quickly (FIFO promotion)
CREATE INDEX IF NOT EXISTS hc2027_waitlist_fifo
  ON public.hc2027_registrations (created_at ASC)
  WHERE status = 'waitlisted';

-- Allow service-role to update status (already bypasses RLS,
-- but document this explicitly for clarity).
-- No additional RLS policy is needed.
