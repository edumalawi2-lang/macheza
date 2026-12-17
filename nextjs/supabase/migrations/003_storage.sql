insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
('avatars','avatars',true,5242880,array['image/jpeg','image/png','image/webp']),
('chat-media','chat-media',false,104857600,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','audio/mpeg','audio/webm','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
('story-media','story-media',false,52428800,array['image/jpeg','image/png','image/webp','video/mp4']),
('post-media','post-media',true,52428800,array['image/jpeg','image/png','image/webp','video/mp4']),
('market-media','market-media',true,10485760,array['image/jpeg','image/png','image/webp']);
create policy "avatar public read" on storage.objects for select using(bucket_id='avatars');
create policy "avatar own upload" on storage.objects for insert with check(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "chat media auth read" on storage.objects for select using(bucket_id='chat-media' and auth.role()='authenticated');
create policy "chat media own upload" on storage.objects for insert with check(bucket_id='chat-media' and (storage.foldername(name))[1]=auth.uid()::text);
