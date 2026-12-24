-- Hotel chosen by the organiser for each registration.
ALTER TABLE public.hc2027_registrations
  ADD COLUMN IF NOT EXISTS hotel_name         text,
  ADD COLUMN IF NOT EXISTS hotel_rooms        integer,
  ADD COLUMN IF NOT EXISTS hotel_room_numbers text;

NOTIFY pgrst, 'reload schema';
