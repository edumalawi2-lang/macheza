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
