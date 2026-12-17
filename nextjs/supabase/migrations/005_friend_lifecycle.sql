create or replace function public.send_friend_request(target_user uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  request_id uuid;
begin
  if auth.uid() is null or target_user = auth.uid() then
    raise exception 'Invalid friend request';
  end;

  if exists (
    select 1 from public.friendships
    where (user_a = auth.uid() and user_b = target_user)
       or (user_a = target_user and user_b = auth.uid())
  ) then
    raise exception 'You are already friends';
  end;

  if exists (
    select 1 from public.friend_requests
    where from_user = auth.uid() and to_user = target_user
      and status = 'pending'
  ) then
    raise exception 'Friend request already sent';
  end;

  if exists (
    select 1 from public.friend_requests
    where from_user = target_user and to_user = auth.uid()
      and status = 'pending'
  ) then
    raise exception 'This person already sent you a request';
  end;

  insert into public.friend_requests (from_user, to_user)
  values (auth.uid(), target_user)
  on conflict (from_user, to_user)
  do update set status = 'pending', resolved_at = null, created_at = now()
  returning id into request_id;

  return request_id;
end;
$$;

create or replace function public.accept_friend_request(request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  request_row public.friend_requests;
begin
  select * into request_row
  from public.friend_requests
  where id = request_id and to_user = auth.uid() and status = 'pending'
  for update;

  if not found then
    raise exception 'Friend request not found';
  end;

  update public.friend_requests
  set status = 'accepted', resolved_at = now()
  where id = request_id;

  insert into public.friendships (user_a, user_b)
  values (
    least(request_row.from_user, request_row.to_user),
    greatest(request_row.from_user, request_row.to_user)
  )
  on conflict (user_a, user_b) do nothing;

  return true;
end;
$$;

create or replace function public.decline_friend_request(request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.friend_requests
  set status = 'declined', resolved_at = now()
  where id = request_id and to_user = auth.uid() and status = 'pending';
  if not found then
    raise exception 'Friend request not found';
  end;
  return true;
end;
$$;

create or replace function public.cancel_friend_request(request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.friend_requests
  where id = request_id and from_user = auth.uid() and status = 'pending';
  if not found then
    raise exception 'Friend request not found';
  end;
  return true;
end;
$$;

create or replace function public.remove_friend(friend_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.friendships
  where (user_a = auth.uid() and user_b = friend_id)
     or (user_a = friend_id and user_b = auth.uid());
  if not found then
    raise exception 'Friend not found';
  end;
  return true;
end;
$$;

revoke all on function public.send_friend_request(uuid) from public;
revoke all on function public.accept_friend_request(uuid) from public;
revoke all on function public.decline_friend_request(uuid) from public;
revoke all on function public.cancel_friend_request(uuid) from public;
revoke all on function public.remove_friend(uuid) from public;

grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.accept_friend_request(uuid) to authenticated;
grant execute on function public.decline_friend_request(uuid) to authenticated;
grant execute on function public.cancel_friend_request(uuid) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
