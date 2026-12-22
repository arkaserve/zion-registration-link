-- Add arrival_time column and drop removed accommodation columns
ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS arrival_time text,
  DROP COLUMN IF EXISTS accessibility_needs,
  DROP COLUMN IF EXISTS dietary_needs,
  DROP COLUMN IF EXISTS other_needs;
