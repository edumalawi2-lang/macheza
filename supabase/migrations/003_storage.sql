insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values
  ('avatars','avatars',true,5242880,array['image/jpeg','image/png','image/webp']),
  ('chat-media','chat-media',false,104857600,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','audio/mpeg','audio/webm','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('story-media','story-media',false,52428800,array['image/jpeg','image/png','image/webp','video/mp4']),
  ('post-media','post-media',true,52428800,array['image/jpeg','image/png','image/webp','video/mp4']),
  ('market-media','market-media',true,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

do $$
declare
  policy_record record;
begin
  for policy_record in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
  loop
    execute format(
      'drop policy if exists %I on storage.objects',
      policy_record.policyname
    );
  end loop;
end;
$$;

create policy "avatar public read" on storage.objects for select using (bucket_id='avatars');
create policy "avatar own upload" on storage.objects for insert with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "avatar own update" on storage.objects for update using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "chat media member read" on storage.objects for select using (
  bucket_id='chat-media'
  and public.is_conversation_member((storage.foldername(name))[2]::uuid)
);
create policy "chat media own upload" on storage.objects for insert with check (bucket_id='chat-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "story media own upload" on storage.objects for insert with check (bucket_id='story-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "story media authenticated read" on storage.objects for select using (bucket_id='story-media');
create policy "post media own upload" on storage.objects for insert with check (bucket_id='post-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "post media public read" on storage.objects for select using (bucket_id='post-media');
create policy "market media own upload" on storage.objects for insert with check (bucket_id='market-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "market media public read" on storage.objects for select using (bucket_id='market-media');
