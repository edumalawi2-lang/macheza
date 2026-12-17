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
