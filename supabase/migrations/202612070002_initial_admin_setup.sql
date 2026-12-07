create table if not exists public.initial_admin_setup_tokens (
  id boolean primary key default true check (id = true),
  token_hash text not null,
  consumed_at timestamptz
);
alter table public.initial_admin_setup_tokens enable row level security;
revoke all on table public.initial_admin_setup_tokens from public, anon, authenticated;

create or replace function public.consume_initial_admin_setup_token(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_token is null or length(p_token) > 200 then
    return false;
  end if;
  perform pg_advisory_xact_lock(8675309);
  if exists (select 1 from public.profiles where role = 'admin') then
    return false;
  end if;
  update public.initial_admin_setup_tokens
  set consumed_at = now()
  where id = true and token_hash = md5(p_token) and consumed_at is null;
  return found;
end;
$$;
revoke all on function public.consume_initial_admin_setup_token(text) from public, anon, authenticated;
grant execute on function public.consume_initial_admin_setup_token(text) to service_role;