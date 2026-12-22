alter table public.users
  add column if not exists auth_user_id uuid
  references auth.users (id) on delete cascade;

create unique index if not exists users_auth_user_id_key
  on public.users (auth_user_id);

alter table public.users drop column if exists password_hash;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (username, role, auth_user_id)
  values (
    coalesce(new.raw_user_meta_data ->> 'username', new.email, new.id::text),
    'customer',
    new.id
  )
  on conflict (auth_user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
