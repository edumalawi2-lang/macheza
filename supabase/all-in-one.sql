-- Source: 001_initial_schema.sql
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[A-Za-z0-9_]{3,32}$'),
  name text not null check (char_length(name) between 1 and 60),
  avatar_url text,
  status text not null default '',
  theme text not null default 'system' check (theme in ('light','dark','system')),
  font_family text not null default 'system',
  last_seen timestamptz,
  is_admin boolean not null default false,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.privacy_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  last_seen_visibility text not null default 'contacts',
  online_visibility text not null default 'same_as_last_seen',
  profile_photo_visibility text not null default 'everyone',
  about_visibility text not null default 'everyone',
  stories_visibility text not null default 'contacts',
  default_post_visibility text not null default 'everyone',
  read_receipts boolean not null default true,
  group_invites text not null default 'contacts',
  updated_at timestamptz not null default now()
);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a,user_b),
  check (user_a < user_b)
);

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references public.profiles(id) on delete cascade,
  to_user uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (from_user,to_user)
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  blocked_at timestamptz not null default now(),
  primary key (blocker_id,blocked_id)
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'direct' check (type in ('direct','group')),
  name text,
  description text,
  photo_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('admin','member')),
  muted boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (conversation_id,user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) <= 4000),
  attachment_url text,
  attachment_kind text,
  reply_to uuid references public.messages(id) on delete set null,
  forwarded_from uuid references public.messages(id) on delete set null,
  view_once boolean not null default false,
  expires_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null,
  created_at timestamptz not null default now(),
  primary key (message_id,user_id)
);

create table if not exists public.message_receipts (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  delivered_at timestamptz,
  read_at timestamptz,
  primary key (message_id,user_id)
);

create table if not exists public.message_media_views (
  message_id uuid not null references public.messages(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (message_id,viewer_id)
);

create table if not exists public.pinned_messages (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  message_id uuid not null references public.messages(id) on delete cascade,
  pinned_by uuid not null references public.profiles(id) on delete cascade,
  pinned_at timestamptz not null default now(),
  primary key (conversation_id,message_id)
);

create table if not exists public.chat_customizations (
  user_id uuid not null references public.profiles(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  background_url text,
  bubble_color text,
  font_size smallint,
  updated_at timestamptz not null default now(),
  primary key (user_id,conversation_id)
);

create table if not exists public.chat_archives (
  user_id uuid not null references public.profiles(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  archived_at timestamptz not null default now(),
  primary key (user_id,conversation_id)
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '',
  media_url text,
  shared_from uuid references public.stories(id) on delete set null,
  share_caption text not null default '',
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);

create table if not exists public.story_views (
  story_id uuid not null references public.stories(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id,viewer_id)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  image_url text,
  visibility text not null default 'everyone',
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null default 'like',
  created_at timestamptz not null default now(),
  primary key (post_id,user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.post_comments(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.post_shares (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  caption text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.market_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  price numeric(12,2) not null,
  currency text not null default 'MWK',
  image_url text,
  status text not null default 'available',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.support_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null,
  subject text not null,
  details text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists public.group_polls (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  message_id uuid references public.messages(id) on delete cascade,
  question text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.group_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.group_polls(id) on delete cascade,
  label text not null
);

create table if not exists public.group_poll_votes (
  poll_id uuid not null references public.group_polls(id) on delete cascade,
  option_id uuid not null references public.group_poll_options(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  voted_at timestamptz not null default now(),
  primary key (poll_id,user_id)
);

create table if not exists public.typing_indicators (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (conversation_id,user_id)
);

create table if not exists public.call_sessions (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  initiated_by uuid not null references public.profiles(id) on delete cascade,
  call_type text not null check (call_type in ('voice','video')),
  status text not null default 'ringing' check (status in ('ringing','active','ended','missed')),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  endpoint_hash text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.social_connections (
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('facebook','instagram')),
  provider_user_id text not null,
  account_name text not null,
  access_token_encrypted text not null,
  token_expires_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id,provider)
);

create index if not exists conversations_members_user_idx on public.conversation_members(user_id);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id,created_at desc);
create index if not exists friend_requests_to_status_idx on public.friend_requests(to_user,status);
create index if not exists notifications_user_created_idx on public.notifications(user_id,created_at desc);
create index if not exists posts_feed_idx on public.posts(created_at desc);
create index if not exists stories_expiry_idx on public.stories(expires_at);


-- Source: 002_rls.sql
alter table public.profiles enable row level security;
alter table public.privacy_settings enable row level security;
alter table public.friendships enable row level security;
alter table public.friend_requests enable row level security;
alter table public.user_blocks enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.message_receipts enable row level security;
alter table public.message_media_views enable row level security;
alter table public.pinned_messages enable row level security;
alter table public.chat_customizations enable row level security;
alter table public.chat_archives enable row level security;
alter table public.stories enable row level security;
alter table public.story_views enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.post_shares enable row level security;
alter table public.market_listings enable row level security;
alter table public.notifications enable row level security;
alter table public.support_reports enable row level security;
alter table public.group_polls enable row level security;
alter table public.group_poll_options enable row level security;
alter table public.group_poll_votes enable row level security;
alter table public.typing_indicators enable row level security;
alter table public.call_sessions enable row level security;
alter table public.ai_messages enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.social_connections enable row level security;

do $$
declare
  policy_record record;
begin
  for policy_record in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
  loop
    execute format(
      'drop policy if exists %I on public.%I',
      policy_record.policyname,
      policy_record.tablename
    );
  end loop;
end;
$$;

create or replace function public.is_conversation_member(conversation_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_members
    where conversation_id = conversation_uuid
      and user_id = auth.uid()
  );
$$;

revoke all on function public.is_conversation_member(uuid) from public;
grant execute on function public.is_conversation_member(uuid) to authenticated;

create or replace function public.is_conversation_creator(conversation_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversations
    where id = conversation_uuid
      and created_by = auth.uid()
  );
$$;

revoke all on function public.is_conversation_creator(uuid) from public;
grant execute on function public.is_conversation_creator(uuid) to authenticated;

create policy "profiles read" on public.profiles for select using (true);
create policy "profiles update own" on public.profiles for update using (id=auth.uid());
create policy "profiles insert own" on public.profiles for insert with check (id=auth.uid());

create policy "privacy own" on public.privacy_settings for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "friendships read" on public.friendships for select using (user_a=auth.uid() or user_b=auth.uid());
create policy "friend requests read" on public.friend_requests for select using (from_user=auth.uid() or to_user=auth.uid());
create policy "friend requests insert" on public.friend_requests for insert with check (from_user=auth.uid());
create policy "friend requests update" on public.friend_requests for update using (to_user=auth.uid());
create policy "blocks own" on public.user_blocks for all using (blocker_id=auth.uid()) with check (blocker_id=auth.uid());

create policy "conversation membership read" on public.conversation_members for select using (
  user_id=auth.uid() or public.is_conversation_member(conversation_id)
);
create policy "conversation read" on public.conversations for select using (
  public.is_conversation_member(id) or created_by=auth.uid()
);
create policy "conversation create" on public.conversations for insert with check (created_by=auth.uid());
create policy "membership insert" on public.conversation_members for insert with check (
  public.is_conversation_creator(conversation_id)
);

create policy "messages read" on public.messages for select using (
  public.is_conversation_member(conversation_id)
);
create policy "messages insert" on public.messages for insert with check (
  sender_id=auth.uid() and public.is_conversation_member(conversation_id)
);
create policy "messages update own" on public.messages for update using (sender_id=auth.uid());
create policy "reactions read" on public.message_reactions for select using (true);
create policy "reactions own" on public.message_reactions for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "receipts own" on public.message_receipts for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "media views own" on public.message_media_views for all using (viewer_id=auth.uid()) with check (viewer_id=auth.uid());
create policy "pins read" on public.pinned_messages for select using (true);

create policy "customizations own" on public.chat_customizations for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "archives own" on public.chat_archives for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "stories read" on public.stories for select using (expires_at>now());
create policy "stories own" on public.stories for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "story views own" on public.story_views for all using (viewer_id=auth.uid()) with check (viewer_id=auth.uid());

create policy "posts read" on public.posts for select using (deleted_at is null);
create policy "posts own" on public.posts for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "likes own" on public.post_likes for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "comments read" on public.post_comments for select using (true);
create policy "comments own" on public.post_comments for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "shares own" on public.post_shares for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "market read" on public.market_listings for select using (true);
create policy "market own" on public.market_listings for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "notifications own" on public.notifications for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "support own" on public.support_reports for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "ai own" on public.ai_messages for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "push own" on public.push_subscriptions for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "social own" on public.social_connections for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "polls read" on public.group_polls for select using (true);
create policy "poll options read" on public.group_poll_options for select using (true);
create policy "poll votes own" on public.group_poll_votes for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "typing own" on public.typing_indicators for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "calls member read" on public.call_sessions for select using (public.is_conversation_member(conversation_id));
create policy "calls member insert" on public.call_sessions for insert with check (
  initiated_by=auth.uid() and public.is_conversation_member(conversation_id)
);
create policy "calls initiator update" on public.call_sessions for update using (initiated_by=auth.uid());


-- Source: 003_storage.sql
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


-- Source: 004_notifications.sql
create or replace function public.notify_conversation_members()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  conversation_name text;
begin
  select coalesce(name, 'Conversation') into conversation_name
  from public.conversations
  where id = new.conversation_id;

  insert into public.notifications(user_id,type,title,body,href)
  select cm.user_id,
         'message',
         conversation_name,
         left(new.body, 120),
         '/messages?conversation=' || new.conversation_id::text
  from public.conversation_members cm
  where cm.conversation_id = new.conversation_id
    and cm.user_id <> new.sender_id;

  return new;
end;
$$;

drop trigger if exists messages_notify_members on public.messages;
create trigger messages_notify_members
after insert on public.messages
for each row execute function public.notify_conversation_members();

create or replace function public.notify_friend_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications(user_id,type,title,body,href)
  values (
    new.to_user,
    'friend_request',
    'New friend request',
    'Someone wants to connect with you.',
    '/requests'
  );
  return new;
end;
$$;

drop trigger if exists friend_requests_notify_user on public.friend_requests;
create trigger friend_requests_notify_user
after insert on public.friend_requests
for each row execute function public.notify_friend_request();


-- Source: 005_user_deletion.sql
-- Allow deleting auth.users without leaving restrictive profile references.
alter table public.conversations
  drop constraint if exists conversations_created_by_fkey,
  add constraint conversations_created_by_fkey
    foreign key (created_by)
    references public.profiles(id)
    on delete set null;

alter table public.messages
  drop constraint if exists messages_sender_id_fkey,
  add constraint messages_sender_id_fkey
    foreign key (sender_id)
    references public.profiles(id)
    on delete cascade;

alter table public.pinned_messages
  drop constraint if exists pinned_messages_pinned_by_fkey,
  add constraint pinned_messages_pinned_by_fkey
    foreign key (pinned_by)
    references public.profiles(id)
    on delete cascade;

alter table public.messages
  drop constraint if exists messages_reply_to_fkey,
  add constraint messages_reply_to_fkey
    foreign key (reply_to)
    references public.messages(id)
    on delete set null,
  drop constraint if exists messages_forwarded_from_fkey,
  add constraint messages_forwarded_from_fkey
    foreign key (forwarded_from)
    references public.messages(id)
    on delete set null;

alter table public.stories
  drop constraint if exists stories_shared_from_fkey,
  add constraint stories_shared_from_fkey
    foreign key (shared_from)
    references public.stories(id)
    on delete set null;

alter table public.post_comments
  drop constraint if exists post_comments_parent_id_fkey,
  add constraint post_comments_parent_id_fkey
    foreign key (parent_id)
    references public.post_comments(id)
    on delete set null;

-- Remove stale direct-chat memberships when a profile is deleted.
delete from public.conversation_members cm
where not exists (
  select 1
  from public.profiles p
  where p.id = cm.user_id
);

delete from public.conversations c
where c.type = 'direct'
  and (
    select count(*)
    from public.conversation_members cm
    where cm.conversation_id = c.id
  ) < 2;


-- Source: 006_conversation_creation.sql
-- Fix conversation-member creation under Row Level Security.
create or replace function public.is_conversation_creator(conversation_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversations
    where id = conversation_uuid
      and created_by = auth.uid()
  );
$$;

revoke all on function public.is_conversation_creator(uuid) from public;
grant execute on function public.is_conversation_creator(uuid) to authenticated;

drop policy if exists "conversation read" on public.conversations;
create policy "conversation read" on public.conversations for select using (
  public.is_conversation_member(id) or created_by=auth.uid()
);

drop policy if exists "membership insert" on public.conversation_members;
create policy "membership insert" on public.conversation_members for insert with check (
  public.is_conversation_creator(conversation_id)
);
