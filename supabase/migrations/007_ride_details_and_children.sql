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
