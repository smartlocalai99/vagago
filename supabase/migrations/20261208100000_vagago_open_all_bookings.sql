-- Open bookings on every listed stay, including the demo listings.
update public.properties set accepts_bookings = true where not accepts_bookings;
