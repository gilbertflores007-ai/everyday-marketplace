drop policy if exists "Authenticated users can upload listing images" on storage.objects;

create policy "Authenticated users can upload listing images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'listing-images');
