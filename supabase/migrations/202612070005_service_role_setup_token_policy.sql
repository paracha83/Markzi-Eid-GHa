create policy "initial_admin_setup_service_role_only"
on public.initial_admin_setup_tokens
for all
to service_role
using (true)
with check (true);
