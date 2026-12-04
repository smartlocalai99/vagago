-- Vagamon Hill Chimes: drop the photo with a phone-camera watermark across it.
delete from public.property_photos
where storage_path like '%/00.jpg'
  and property_id = (select id from public.properties where slug = 'vagamon-hill-chimes');
