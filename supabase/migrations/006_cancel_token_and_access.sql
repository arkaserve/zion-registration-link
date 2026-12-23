-- The cancel link needs this column. The live database already has it; this is for a fresh setup.
ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS cancel_token uuid NOT NULL DEFAULT gen_random_uuid();

-- The website saves registrations from the server, so the public key needs no access.
-- Without this policy, nobody can add rows directly and skip the form's checks and capacity limit.
DROP POLICY IF EXISTS "anon_insert" ON public.hc2027_registrations;

NOTIFY pgrst, 'reload schema';
