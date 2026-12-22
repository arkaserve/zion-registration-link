-- Registration type, and the admin's travel, pickup and drop assignments.
ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS registration_type text
    CHECK (registration_type IN ('single', 'family')),
  ADD COLUMN IF NOT EXISTS travel_group text,
  ADD COLUMN IF NOT EXISTS pickup_by text,
  ADD COLUMN IF NOT EXISTS drop_by text;
NOTIFY pgrst, 'reload schema';
