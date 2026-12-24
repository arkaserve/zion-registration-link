-- Age and gender of each child under 15, in the same order as kid_names.
ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS kid_ages    integer[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS kid_genders text[]    NOT NULL DEFAULT '{}';

NOTIFY pgrst, 'reload schema';
