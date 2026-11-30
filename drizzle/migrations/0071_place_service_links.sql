ALTER TABLE public.places ADD COLUMN IF NOT EXISTS delivery_links jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.places ADD COLUMN IF NOT EXISTS room_booking_url text NOT NULL DEFAULT '';
ALTER TABLE public.places ADD CONSTRAINT places_delivery_links_shape CHECK (jsonb_typeof(delivery_links)='array' AND jsonb_array_length(delivery_links)<=6);
ALTER TABLE public.places ADD CONSTRAINT places_room_booking_url_https CHECK (room_booking_url='' OR (room_booking_url ~ '^https://[^\s]+$' AND length(room_booking_url)<=500));
COMMENT ON COLUMN public.places.delivery_links IS 'Optional official delivery storefront links [{provider,url}], validated server-side against known delivery domains.';
COMMENT ON COLUMN public.places.room_booking_url IS 'Optional official room-booking https link for hotels/homestays.';