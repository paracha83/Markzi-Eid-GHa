-- Apply this migration to an existing Supabase project.
-- New signups must never be able to choose their own privileged role via user metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role, is_active)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'Staff Member'),
    'teacher',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
