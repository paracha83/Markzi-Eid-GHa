-- Apply to an existing Supabase database to enforce the same class-level
-- privacy boundaries as the current schema.sql.
drop policy if exists "teachers_select" on public.teachers;
create policy "teachers_select" on public.teachers for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'teacher' and profile_id = auth.uid())
  );

drop policy if exists "classes_select" on public.classes;
create policy "classes_select" on public.classes for select to authenticated
  using (
    public.current_user_role() in ('admin', 'accountant')
    or (public.current_user_role() = 'teacher' and id in (select public.teacher_class_ids()))
  );

drop policy if exists "students_select" on public.students;
create policy "students_select" on public.students for select to authenticated
  using (
    public.current_user_role() in ('admin', 'accountant')
    or (
      public.current_user_role() = 'teacher'
      and class_id in (select public.teacher_class_ids())
    )
  );

drop policy if exists "teacher_attendance_select" on public.teacher_attendance;
create policy "teacher_attendance_select" on public.teacher_attendance for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'teacher'
      and exists (
        select 1 from public.teachers t
        where t.id = teacher_attendance.teacher_id
          and t.profile_id = auth.uid()
          and t.is_active = true
      )
    )
  );

drop policy if exists "timetable_select" on public.timetable_entries;
create policy "timetable_select" on public.timetable_entries for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'teacher'
      and class_id in (select public.teacher_class_ids())
    )
  );

drop policy if exists "student_photos_select" on storage.objects;
create policy "student_photos_select" on storage.objects for select to authenticated
  using (
    bucket_id = 'student-photos'
    and (
      public.current_user_role() in ('admin', 'accountant')
      or (
        public.current_user_role() = 'teacher'
        and exists (
          select 1 from public.students s
          where s.id::text = (storage.foldername(name))[1]
            and s.class_id in (select public.teacher_class_ids())
        )
      )
    )
  );
