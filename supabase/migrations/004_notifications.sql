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
