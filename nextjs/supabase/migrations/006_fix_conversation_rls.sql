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

drop policy if exists "members read" on public.conversation_members;
create policy "members read"
on public.conversation_members
for select
using (public.is_conversation_member(conversation_members.conversation_id));

drop policy if exists "conversation read" on public.conversations;
create policy "conversation read"
on public.conversations
for select
using (public.is_conversation_member(conversations.id));

drop policy if exists "messages read" on public.messages;
create policy "messages read"
on public.messages
for select
using (public.is_conversation_member(messages.conversation_id));

drop policy if exists "messages insert" on public.messages;
create policy "messages insert"
on public.messages
for insert
with check (
  sender_id = auth.uid()
  and public.is_conversation_member(messages.conversation_id)
);
