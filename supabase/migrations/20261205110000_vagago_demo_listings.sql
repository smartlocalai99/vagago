-- Demo listings shown to owners before they sign. Photos are from the properties' Agoda pages
-- (marked with attribution) and are replaced with the owner's own once they join. Bookings are
-- off (accepts_bookings = false) until then. Delete any of them from the dashboard.

-- Aruvi Mountain Villa
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', 'aruvi-mountain-villa', 'Aruvi Mountain Villa', 'A pet-friendly hillside villa with its own stream.', 'A red-roofed villa on a green slope about 2 km from Vagamon town, with a private stream running through the grounds. Rooms look out over the valley, and pets are welcome.', 'villa', 'published', 'Arappucadu Tunnel Road, near Vagamon', 9.701, 76.917, '14:00', '11:00', '{"pets":true,"smoking":false,"kids":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', 'Arappucadu Tunnel Road, Vagamon', 9.7006, 76.9168);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', 'Standard Room', 'Garden view room, 18 m².', 2, 1, '1 double bed', 1, 256900, 0),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', 'Deluxe Double Room', 'Mountain view room, 33 m².', 3, 1, '1 king bed', 1, 345700, 1),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', 'Deluxe Mountain View', 'Corner room with wide mountain views, 33 m².', 2, 1, '1 king bed', 1, 362900, 2);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/10.jpg', 'Agoda listing (demo)', 0),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/00.jpg', 'Agoda listing (demo)', 1),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/01.jpg', 'Agoda listing (demo)', 2),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/02.jpg', 'Agoda listing (demo)', 3),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/03.jpg', 'Agoda listing (demo)', 4),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/04.jpg', 'Agoda listing (demo)', 5),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/05.jpg', 'Agoda listing (demo)', 6),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/06.jpg', 'Agoda listing (demo)', 7),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/07.jpg', 'Agoda listing (demo)', 8),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/08.jpg', 'Agoda listing (demo)', 9),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/09.jpg', 'Agoda listing (demo)', 10),
  ('9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba/11.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select '9f2e11f8-36e7-4df3-a54f-43c15fd5aaba', id from public.amenities where name in ('Private garden', 'Hot water');

-- Elysian Vale
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('8b467073-f36f-40a0-b049-0a2fac7a8457', 'elysian-vale', 'Elysian Vale', 'Suites above the tea valley, with an infinity pool.', 'A five-star retreat 1.5 km from Vagamon town. Large suites with balconies face the tea valley, and the pool deck looks straight down the hills.', 'resort', 'published', 'Vattappathal, Alanganam Road', 9.699, 76.900, '14:00', '11:00', '{"pets":false,"smoking":false,"kids":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('8b467073-f36f-40a0-b049-0a2fac7a8457', 'Alanganam Road, Vattappathal, Vagamon', 9.699, 76.9);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', 'Plantation Retreat Suite', 'Spacious suite, 49 m².', 3, 1, '1 double bed', 1, 1078600, 0),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', 'Family Suite with Balcony', 'Suite with a private balcony, 50 m².', 3, 1, '1 queen bed', 1, 1218900, 1),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', 'Tea Valley Jacuzzi Suite', 'Suite with a jacuzzi and valley views, 72 m².', 3, 1, '1 double bed', 1, 1499600, 2);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/02.jpg', 'Agoda listing (demo)', 0),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/00.jpg', 'Agoda listing (demo)', 1),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/01.jpg', 'Agoda listing (demo)', 2),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/03.jpg', 'Agoda listing (demo)', 3),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/04.jpg', 'Agoda listing (demo)', 4),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/05.jpg', 'Agoda listing (demo)', 5),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/06.jpg', 'Agoda listing (demo)', 6),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/07.jpg', 'Agoda listing (demo)', 7),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/08.jpg', 'Agoda listing (demo)', 8),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/09.jpg', 'Agoda listing (demo)', 9),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/10.jpg', 'Agoda listing (demo)', 10),
  ('8b467073-f36f-40a0-b049-0a2fac7a8457', '8b467073-f36f-40a0-b049-0a2fac7a8457/11.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select '8b467073-f36f-40a0-b049-0a2fac7a8457', id from public.amenities where name in ('Private garden', 'Balcony or deck', 'Hot water');

-- Falcon Crest Vagamon
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'falcon-crest', 'Falcon Crest Vagamon', 'Balcony rooms and an infinity pool in the hills.', 'A hillside resort at Chottupara with an infinity pool facing the valley. Every room has its own balcony, and the two-bedroom cottage suits families.', 'resort', 'published', 'Chottupara', 9.714, 76.894, '14:00', '11:00', '{"pets":false,"smoking":false,"kids":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'Falcon Crest, Chottupara, Vagamon', 9.714, 76.894);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'Standard Room with Balcony', 'Balcony room, 40 m².', 2, 1, '2 single beds', 1, 409300, 0),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'Deluxe Room with Balcony', 'Balcony room with a king bed, 40 m².', 2, 1, '1 king bed', 1, 411400, 1),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'Two Bedroom Cottage', 'Private cottage with two bedrooms, 82 m².', 4, 2, '2 queen beds', 1, 868200, 2);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/01.jpg', 'Agoda listing (demo)', 0),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/00.jpg', 'Agoda listing (demo)', 1),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/02.jpg', 'Agoda listing (demo)', 2),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/03.jpg', 'Agoda listing (demo)', 3),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/04.jpg', 'Agoda listing (demo)', 4),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/05.jpg', 'Agoda listing (demo)', 5),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/06.jpg', 'Agoda listing (demo)', 6),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/07.jpg', 'Agoda listing (demo)', 7),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/08.jpg', 'Agoda listing (demo)', 8),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/09.jpg', 'Agoda listing (demo)', 9),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/10.jpg', 'Agoda listing (demo)', 10),
  ('aee3a997-c117-4bda-8780-4f6d20de9b56', 'aee3a997-c117-4bda-8780-4f6d20de9b56/11.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select 'aee3a997-c117-4bda-8780-4f6d20de9b56', id from public.amenities where name in ('Private garden', 'Balcony or deck', 'Hot water');

-- Pine Clough Resort
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', 'pine-clough-resort', 'Pine Clough Resort', 'Valley-view rooms on the 4th Mile road.', 'A small resort at Kolahalamedu, about 4 km from Vagamon town. Choose a cosy deluxe room, a balcony room over the valley, or a two-bedroom family suite.', 'resort', 'published', 'Kolahalamedu, 4th Mile Road', 9.664, 76.918, '14:00', '11:00', '{"pets":false,"kids":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', 'Vagamon–4th Mile Road, Kolahalamedu', 9.664, 76.918);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', 'Deluxe Room', 'Compact room, 17 m².', 2, 1, '1 double bed', 1, 349900, 0),
  ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', 'Valley View Room with Balcony', 'Balcony room facing the valley, 21 m².', 2, 1, '1 double bed', 1, 496000, 1),
  ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', '2 Bedroom Family Suite', 'Two bedrooms with a valley-view balcony, 70 m².', 5, 2, '2 queen beds', 1, 870100, 2);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', '99e37b26-d3fc-4ebb-822a-4f79c9f296a4/02.jpg', 'Agoda listing (demo)', 0),
  ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', '99e37b26-d3fc-4ebb-822a-4f79c9f296a4/00.jpg', 'Agoda listing (demo)', 1),
  ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', '99e37b26-d3fc-4ebb-822a-4f79c9f296a4/03.jpg', 'Agoda listing (demo)', 2),
  ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', '99e37b26-d3fc-4ebb-822a-4f79c9f296a4/04.jpg', 'Agoda listing (demo)', 3),
  ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', '99e37b26-d3fc-4ebb-822a-4f79c9f296a4/05.jpg', 'Agoda listing (demo)', 4),
  ('99e37b26-d3fc-4ebb-822a-4f79c9f296a4', '99e37b26-d3fc-4ebb-822a-4f79c9f296a4/06.jpg', 'Agoda listing (demo)', 5);
insert into public.property_amenities (property_id, amenity_id) select '99e37b26-d3fc-4ebb-822a-4f79c9f296a4', id from public.amenities where name in ('Balcony or deck', 'Hot water');

-- Priyas Villa Vagamon
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('551bbc05-7e10-440e-82e9-1e3034646978', 'priyas-villa', 'Priyas Villa Vagamon', 'Green-roofed villa rooms with valley balconies.', 'A villa stay at Chottupara, about 1.5 km from Vagamon town. Bright wooden-floored rooms open onto balconies over the hills.', 'villa', 'published', 'Chottupara', 9.716, 76.891, '14:00', '11:00', '{"pets":false,"smoking":false,"kids":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('551bbc05-7e10-440e-82e9-1e3034646978', 'Chottupara, Vagamon', 9.716, 76.891);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('551bbc05-7e10-440e-82e9-1e3034646978', 'Deluxe Room', 'Room with a double bed, 17 m².', 2, 1, '1 double bed', 1, 318400, 0),
  ('551bbc05-7e10-440e-82e9-1e3034646978', 'Standard Family Room', 'Room for four, 18 m².', 4, 1, '2 double beds', 1, 329900, 1),
  ('551bbc05-7e10-440e-82e9-1e3034646978', 'Premium Room', 'Premium room with a balcony, 18 m².', 2, 1, '1 double bed', 1, 779800, 2);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/00.jpg', 'Agoda listing (demo)', 0),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/01.jpg', 'Agoda listing (demo)', 1),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/02.jpg', 'Agoda listing (demo)', 2),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/03.jpg', 'Agoda listing (demo)', 3),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/04.jpg', 'Agoda listing (demo)', 4),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/05.jpg', 'Agoda listing (demo)', 5),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/06.jpg', 'Agoda listing (demo)', 6),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/07.jpg', 'Agoda listing (demo)', 7),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/08.jpg', 'Agoda listing (demo)', 8),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/09.jpg', 'Agoda listing (demo)', 9),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/10.jpg', 'Agoda listing (demo)', 10),
  ('551bbc05-7e10-440e-82e9-1e3034646978', '551bbc05-7e10-440e-82e9-1e3034646978/11.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select '551bbc05-7e10-440e-82e9-1e3034646978', id from public.amenities where name in ('Kitchenette', 'Private garden', 'Dining space', 'Hot water');

-- SAJ Vagamon Hideout
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'saj-vagamon-hideout', 'SAJ Vagamon Hideout', 'Lakeside cottages and misty pools.', 'A premium hideout at Kolahalamedu with lakeside cottages, wood-panelled rooms and pools that disappear into the morning mist. Pets are welcome.', 'resort', 'published', 'Kolahalamedu', 9.659, 76.921, '15:00', '12:00', '{"pets":true,"smoking":false,"kids":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'Kolahalamedu, Vagamon', 9.6595, 76.9215);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'Family Double Room', 'Room for families, 37 m².', 3, 1, '2 king beds', 1, 2058700, 0),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'Lakeside Cottage', 'Cottage by the lake, 25 m².', 3, 1, '1 queen bed', 1, 2082000, 1);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/05.jpg', 'Agoda listing (demo)', 0),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/00.jpg', 'Agoda listing (demo)', 1),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/01.jpg', 'Agoda listing (demo)', 2),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/02.jpg', 'Agoda listing (demo)', 3),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/03.jpg', 'Agoda listing (demo)', 4),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/04.jpg', 'Agoda listing (demo)', 5),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/06.jpg', 'Agoda listing (demo)', 6),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/07.jpg', 'Agoda listing (demo)', 7),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/08.jpg', 'Agoda listing (demo)', 8),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/09.jpg', 'Agoda listing (demo)', 9),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/10.jpg', 'Agoda listing (demo)', 10),
  ('f6eaf812-efbe-46a6-a4f9-2ef07c24e347', 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347/11.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select 'f6eaf812-efbe-46a6-a4f9-2ef07c24e347', id from public.amenities where name in ('Private garden', 'Hot water');

-- The Nook Vagamon
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'the-nook-vagamon', 'The Nook Vagamon', 'Garden cottages made for two.', 'Cottages set in a garden at Kappipathal, about 7 km from Vagamon town, with a glass-walled dining hall. Pets are welcome.', 'cottage', 'published', 'Kappipathal, 4th Mile Road', 9.677, 76.966, '12:00', '11:00', '{"pets":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'Kochukaruntharuvi–4th Mile Road, Kappipathal', 9.6773, 76.966);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'Cottage with Garden View', 'Garden cottage, 19 m².', 2, 1, '1 double bed', 1, 381000, 0),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'Premium Couple Cottage', 'Premium cottage for couples.', 2, 1, '1 double bed', 1, 402400, 1);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/02.jpg', 'Agoda listing (demo)', 0),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/00.jpg', 'Agoda listing (demo)', 1),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/01.jpg', 'Agoda listing (demo)', 2),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/03.jpg', 'Agoda listing (demo)', 3),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/04.jpg', 'Agoda listing (demo)', 4),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/05.jpg', 'Agoda listing (demo)', 5),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/06.jpg', 'Agoda listing (demo)', 6),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/07.jpg', 'Agoda listing (demo)', 7),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/08.jpg', 'Agoda listing (demo)', 8),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/09.jpg', 'Agoda listing (demo)', 9),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/10.jpg', 'Agoda listing (demo)', 10),
  ('a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af/11.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select 'a54a21c2-e1a9-47b1-a0eb-4fb9b3b952af', id from public.amenities where name in ('Private garden', 'Balcony or deck', 'Dining space', 'Hot water');

-- Theeram Agro Farm Hill Resort
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('6210cccb-74c5-4e5a-b050-747d2283a551', 'theeram-agro-farm', 'Theeram Agro Farm Hill Resort', 'A farm resort with a pool above the valley.', 'A hill resort on a working farm about 7 km from Vagamon town, with a pool and wide terraces facing the mountains. Family rooms sleep four.', 'resort', 'published', 'Kochukaruntharuvi Estate Road', 9.679, 76.963, '14:00', '11:30', '{"pets":true,"smoking":false,"kids":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('6210cccb-74c5-4e5a-b050-747d2283a551', 'Estate Road, Kochukaruntharuvi, Vagamon', 9.679, 76.963);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('6210cccb-74c5-4e5a-b050-747d2283a551', 'Family Room with Mountain View', 'Family room with mountain views, 28 m².', 4, 1, '2 single beds, 2 queen beds', 1, 458400, 0);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/07.jpg', 'Agoda listing (demo)', 0),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/00.jpg', 'Agoda listing (demo)', 1),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/01.jpg', 'Agoda listing (demo)', 2),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/02.jpg', 'Agoda listing (demo)', 3),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/03.jpg', 'Agoda listing (demo)', 4),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/04.jpg', 'Agoda listing (demo)', 5),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/05.jpg', 'Agoda listing (demo)', 6),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/06.jpg', 'Agoda listing (demo)', 7),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/08.jpg', 'Agoda listing (demo)', 8),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/09.jpg', 'Agoda listing (demo)', 9),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/10.jpg', 'Agoda listing (demo)', 10),
  ('6210cccb-74c5-4e5a-b050-747d2283a551', '6210cccb-74c5-4e5a-b050-747d2283a551/11.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select '6210cccb-74c5-4e5a-b050-747d2283a551', id from public.amenities where name in ('Private garden', 'Dining space', 'Balcony or deck', 'Hot water');

-- Udaya Hills Vagamon Resort
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('d3878459-9047-48f8-a13c-476f7a652f17', 'udaya-hills-resort', 'Udaya Hills Vagamon Resort', 'Wooden cottages on a misty hilltop.', 'A 4.5-star cottage resort on Motta Kunnu at Kolahalamedu. Warm wooden rooms, big windows and views of the clouds rolling over the hills.', 'resort', 'published', 'Kolahalamedu, 4th Mile Road', 9.663, 76.922, '14:00', '12:00', '{"pets":false,"smoking":false,"kids":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('d3878459-9047-48f8-a13c-476f7a652f17', 'Motta Kunnu, Vagamon–4th Mile Road, Kolahalamedu', 9.663, 76.9225);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'Family Room', 'Family room, 25 m².', 3, 1, '1 king bed, 1 sofa bed', 1, 360000, 0),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'Suite with Mountain View', 'Suite with mountain views, 40 m².', 3, 1, '1 king bed, 1 sofa bed', 1, 400000, 1);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/06.jpg', 'Agoda listing (demo)', 0),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/00.jpg', 'Agoda listing (demo)', 1),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/01.jpg', 'Agoda listing (demo)', 2),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/02.jpg', 'Agoda listing (demo)', 3),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/03.jpg', 'Agoda listing (demo)', 4),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/04.jpg', 'Agoda listing (demo)', 5),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/05.jpg', 'Agoda listing (demo)', 6),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/07.jpg', 'Agoda listing (demo)', 7),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/08.jpg', 'Agoda listing (demo)', 8),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/09.jpg', 'Agoda listing (demo)', 9),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/10.jpg', 'Agoda listing (demo)', 10),
  ('d3878459-9047-48f8-a13c-476f7a652f17', 'd3878459-9047-48f8-a13c-476f7a652f17/11.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select 'd3878459-9047-48f8-a13c-476f7a652f17', id from public.amenities where name in ('Kitchenette', 'Private garden', 'Balcony or deck', 'Hot water');

-- Vaga Nakshathra Suites
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('d2231123-b64e-4cd2-820c-02887c006eb5', 'vaga-nakshathra-suites', 'Vaga Nakshathra Suites', 'Modern suites a short walk from town.', 'A 4-star hotel near the Mosco tea factory, close to Vagamon town. Bright rooms with king beds, mountain-view options and a restaurant with valley windows.', 'hotel', 'published', 'Near Mosco tea factory', 9.693, 76.911, '14:00', '11:00', '{"pets":false,"smoking":false,"kids":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('d2231123-b64e-4cd2-820c-02887c006eb5', 'Near Mosco tea factory, Vagamon', 9.693, 76.911);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'Deluxe Room', 'Room with a king bed, 22 m².', 3, 1, '1 king bed', 1, 332300, 0),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'Executive Mountain View Room', 'Mountain view room, 28 m².', 3, 1, '1 queen bed', 1, 407200, 1),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'Suite with Balcony', 'Large suite with a balcony, 66 m².', 3, 1, '1 king bed', 1, 468300, 2);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/11.jpg', 'Agoda listing (demo)', 0),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/00.jpg', 'Agoda listing (demo)', 1),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/01.jpg', 'Agoda listing (demo)', 2),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/02.jpg', 'Agoda listing (demo)', 3),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/03.jpg', 'Agoda listing (demo)', 4),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/04.jpg', 'Agoda listing (demo)', 5),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/05.jpg', 'Agoda listing (demo)', 6),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/06.jpg', 'Agoda listing (demo)', 7),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/07.jpg', 'Agoda listing (demo)', 8),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/08.jpg', 'Agoda listing (demo)', 9),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/09.jpg', 'Agoda listing (demo)', 10),
  ('d2231123-b64e-4cd2-820c-02887c006eb5', 'd2231123-b64e-4cd2-820c-02887c006eb5/10.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select 'd2231123-b64e-4cd2-820c-02887c006eb5', id from public.amenities where name in ('Private garden', 'Dining space', 'Hot water');

-- Vagamon Hill Chimes
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('8509b40b-56b3-4ac2-af72-cb8f73318759', 'vagamon-hill-chimes', 'Vagamon Hill Chimes', 'Budget-friendly rooms with mountain balconies.', 'A 3-star stay at Vazhikkadavu, a few minutes from Vagamon town. Clean, colourful rooms with balconies over the hills, at an easy price.', 'hotel', 'published', 'Vazhikkadavu, near Vagamon town', 9.691, 76.908, '14:00', '11:00', '{"pets":false,"smoking":false,"kids":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('8509b40b-56b3-4ac2-af72-cb8f73318759', 'Vazhikkadavu, Vagamon', 9.6905, 76.908);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', 'Mountain View Room', 'Room with a mountain-view balcony.', 2, 1, '1 queen bed', 1, 166100, 0);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/03.jpg', 'Agoda listing (demo)', 0),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/00.jpg', 'Agoda listing (demo)', 1),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/01.jpg', 'Agoda listing (demo)', 2),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/02.jpg', 'Agoda listing (demo)', 3),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/04.jpg', 'Agoda listing (demo)', 4),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/05.jpg', 'Agoda listing (demo)', 5),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/06.jpg', 'Agoda listing (demo)', 6),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/07.jpg', 'Agoda listing (demo)', 7),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/08.jpg', 'Agoda listing (demo)', 8),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/09.jpg', 'Agoda listing (demo)', 9),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/10.jpg', 'Agoda listing (demo)', 10),
  ('8509b40b-56b3-4ac2-af72-cb8f73318759', '8509b40b-56b3-4ac2-af72-cb8f73318759/11.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select '8509b40b-56b3-4ac2-af72-cb8f73318759', id from public.amenities where name in ('Balcony or deck', 'Hot water');

-- Vanilla County Heritage Plantation Bungalow
insert into public.properties (id, slug, name, tagline, description, stay_style, status, area, approx_latitude, approx_longitude, check_in_time, check_out_time, house_policies, cancellation_policy, accepts_bookings, published_at)
values ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'vanilla-county', 'Vanilla County Heritage Plantation Bungalow', 'A heritage bungalow on a working plantation.', 'A colonial-era plantation bungalow on the Mavady estate, 5.5 km from Vagamon, with lawns, old trees and a pool. Home-style hospitality in a quiet corner of the hills.', 'homestay', 'published', 'Mavady Estate, Teekoy', 9.696, 76.858, '14:00', '11:00', '{"pets":false,"smoking":false,"kids":true,"couples":true}', 'Free cancellation until 48 hours before check-in.', false, now());
insert into public.property_locations (property_id, address_line, latitude, longitude) values ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'Mavady Estate, Teekoy, Vagamon', 9.696, 76.858);
insert into public.room_types (property_id, name, description, max_guests, bedrooms, beds, total_units, base_rate_paise, sort_order) values
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'Deluxe Room', 'Garden view room, 20 m².', 2, 1, '3 single beds', 1, 623000, 0);
insert into public.property_photos (property_id, storage_path, attribution, sort_order) values
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/06.jpg', 'Agoda listing (demo)', 0),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/00.jpg', 'Agoda listing (demo)', 1),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/01.jpg', 'Agoda listing (demo)', 2),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/02.jpg', 'Agoda listing (demo)', 3),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/03.jpg', 'Agoda listing (demo)', 4),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/04.jpg', 'Agoda listing (demo)', 5),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/05.jpg', 'Agoda listing (demo)', 6),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/07.jpg', 'Agoda listing (demo)', 7),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/08.jpg', 'Agoda listing (demo)', 8),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/09.jpg', 'Agoda listing (demo)', 9),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/10.jpg', 'Agoda listing (demo)', 10),
  ('af3a7521-d8e3-4dc0-a2d2-3539cefec291', 'af3a7521-d8e3-4dc0-a2d2-3539cefec291/11.jpg', 'Agoda listing (demo)', 11);
insert into public.property_amenities (property_id, amenity_id) select 'af3a7521-d8e3-4dc0-a2d2-3539cefec291', id from public.amenities where name in ('Private garden', 'Dining space', 'Hot water');
