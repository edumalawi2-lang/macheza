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
