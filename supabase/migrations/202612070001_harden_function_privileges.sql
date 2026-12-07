-- Harden callable function privileges and pin the trigger function search_path.
alter function public.set_updated_at() set search_path = public;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

revoke execute on function public.current_user_role() from public, anon;
grant execute on function public.current_user_role() to authenticated;

revoke execute on function public.teacher_class_ids() from public, anon;
grant execute on function public.teacher_class_ids() to authenticated;

revoke execute on function public.next_admission_no() from public, anon;
grant execute on function public.next_admission_no() to authenticated;

revoke execute on function public.next_receipt_no(text) from public, anon;
grant execute on function public.next_receipt_no(text) to authenticated;
