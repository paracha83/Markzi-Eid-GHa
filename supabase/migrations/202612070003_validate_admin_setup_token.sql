create or replace function public.is_valid_initial_admin_setup_token(p_token text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select p_token is not null
    and length(p_token) between 60 and 200
    and not exists (select 1 from public.profiles where role = 'admin')
    and exists (
      select 1 from public.initial_admin_setup_tokens
      where id = true and token_hash = md5(p_token) and consumed_at is null
    );
$$;
revoke all on function public.is_valid_initial_admin_setup_token(text) from public, anon, authenticated;
grant execute on function public.is_valid_initial_admin_setup_token(text) to service_role;
