-- ============================================================================
-- Noor Madrasa Manager (Markazi Eidgah Sharif)
-- Complete PostgreSQL / Supabase Schema, RPC Functions, RLS & Seed Data
-- Aligned with 05_Backend_Schema.md
-- ============================================================================

-- 1. Enums
do $$ begin create type app_role as enum ('admin', 'teacher', 'accountant'); exception when duplicate_object then null; end $$;
do $$ begin create type attendance_status as enum ('present', 'absent', 'leave'); exception when duplicate_object then null; end $$;
do $$ begin create type contact_method as enum ('call', 'whatsapp'); exception when duplicate_object then null; end $$;
do $$ begin create type exam_type as enum ('monthly', 'quarterly', 'annual'); exception when duplicate_object then null; end $$;
do $$ begin create type payment_method as enum ('cash', 'bank', 'jazzcash', 'easypaisa'); exception when duplicate_object then null; end $$;
do $$ begin create type donation_type as enum ('zakat', 'sadqat', 'atiyat', 'general'); exception when duplicate_object then null; end $$;
do $$ begin create type expense_category as enum ('tankhwah', 'khana', 'utilities', 'imarat', 'kitaben', 'digar'); exception when duplicate_object then null; end $$;
do $$ begin create type announcement_audience as enum ('all', 'parents', 'teachers'); exception when duplicate_object then null; end $$;

-- 2. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  role app_role not null default 'teacher',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.madrasa_settings (
  id int primary key default 1 check (id = 1),
  madrasa_name text not null default 'Markazi Eidgah Sharif',
  logo_url text not null default '/logo/logo-full-color.png',
  address text not null default '',
  phone text not null default '',
  country_code text not null default '92',
  wa_absent_template text not null default 'Assalamu alaikum {father} sahab. Aap ka bacha {student} ({class}) aaj {date} ko {madrasa} mein ghair hazir hai. Barae meherbani khairiyat ki ittila dein.',
  wa_fee_template text not null default 'Assalamu alaikum {father} sahab. {student} ki {month} ki fees Rs {amount} baqaya hai. Barae meherbani ada farma dein. Jazakallah. - {madrasa}',
  language text not null default 'ur',
  theme text not null default 'light',
  updated_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null default '',
  subject text not null default '',
  monthly_salary numeric(12,2) not null default 0,
  profile_id uuid references public.profiles(id) on delete set null,
  is_active boolean not null default true,
  joined_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  teacher_id uuid references public.teachers(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  admission_no text unique not null,
  full_name text not null,
  father_name text not null,
  class_id uuid not null references public.classes(id),
  phone text not null,
  whatsapp_enabled boolean not null default true,
  address text not null default '',
  date_of_birth date,
  photo_url text,
  monthly_fee numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  paras_completed int not null default 0 check (paras_completed between 0 and 30),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  attendance_date date not null,
  status attendance_status not null,
  marked_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (student_id, attendance_date)
);

create table if not exists public.teacher_attendance (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  attendance_date date not null,
  status attendance_status not null,
  created_at timestamptz not null default now(),
  unique (teacher_id, attendance_date)
);

create table if not exists public.absence_contacts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  contact_date date not null,
  method contact_method not null,
  contacted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.sabaq_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  record_date date not null,
  sabaq text not null default '',
  sabqi text not null default '',
  manzil text not null default '',
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (student_id, record_date)
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  exam_type exam_type not null,
  class_id uuid not null references public.classes(id),
  exam_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_results (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  subject text not null,
  marks_obtained numeric(6,2) not null,
  total_marks numeric(6,2) not null default 100,
  created_at timestamptz not null default now(),
  unique (exam_id, student_id, subject)
);

create table if not exists public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  teacher_id uuid references public.teachers(id) on delete set null,
  day_of_week smallint not null check (day_of_week between 0 and 5),
  period_label text not null default '',
  start_time time not null,
  end_time time not null,
  subject text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  audience announcement_audience not null default 'all',
  is_pinned boolean not null default false,
  send_whatsapp boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  fee_month date not null,
  amount numeric(12,2) not null,
  payment_method payment_method not null default 'cash',
  receipt_no text unique not null,
  received_by uuid references public.profiles(id) on delete set null,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (student_id, fee_month)
);

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_name text not null,
  donation_type donation_type not null,
  amount numeric(12,2) not null check (amount > 0),
  donation_date date not null,
  receipt_no text unique not null,
  note text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  category expense_category not null,
  amount numeric(12,2) not null check (amount > 0),
  expense_date date not null,
  note text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Indexes
create index if not exists idx_students_class_id on public.students (class_id);
create index if not exists idx_students_full_name on public.students (full_name);
create index if not exists idx_students_is_active on public.students (is_active);
create index if not exists idx_attendance_date on public.attendance (attendance_date);
create index if not exists idx_fee_payments_month on public.fee_payments (fee_month);
create index if not exists idx_donations_date on public.donations (donation_date);
create index if not exists idx_expenses_date on public.expenses (expense_date);
create index if not exists idx_absence_contacts_date_student on public.absence_contacts (contact_date, student_id);
create index if not exists idx_exam_results_exam_id on public.exam_results (exam_id);
create index if not exists idx_timetable_class_day on public.timetable_entries (class_id, day_of_week);

-- 4. Functions & Triggers
create or replace function public.current_user_role()
returns app_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.teacher_class_ids()
returns setof uuid
language sql
security definer
stable
set search_path = public
as $$
  select c.id
  from public.classes c
  join public.teachers t on t.id = c.teacher_id
  where t.profile_id = auth.uid() and t.is_active = true;
$$;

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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.next_admission_no()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  max_num int;
begin
  select coalesce(max(substring(admission_no from '(\d+)')::int), 0)
  into max_num
  from public.students
  where admission_no ~ '^A-\d+$';
  return 'A-' || lpad((max_num + 1)::text, 3, '0');
end;
$$;

alter table public.students
  alter column admission_no set default public.next_admission_no();

create or replace function public.next_receipt_no(prefix text default 'R')
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  safe_prefix text;
  max_num int := 0;
begin
  safe_prefix := case when upper(prefix) = 'D' then 'D' else 'R' end;
  if safe_prefix = 'D' then
    select coalesce(max(substring(receipt_no from '(\d+)')::int), 0)
    into max_num
    from public.donations
    where receipt_no ~ '^D-\d+$';
  else
    select coalesce(max(substring(receipt_no from '(\d+)')::int), 0)
    into max_num
    from public.fee_payments
    where receipt_no ~ '^R-\d+$';
  end if;
  return safe_prefix || '-' || lpad((max_num + 1)::text, 4, '0');
end;
$$;

create or replace function public.fee_status_for_month(p_month date)
returns table (
  student_id uuid,
  payable numeric,
  paid_amount numeric,
  status text
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    s.id as student_id,
    greatest(0, coalesce(s.monthly_fee, 0) - coalesce(s.discount, 0)) as payable,
    coalesce(fp.amount, 0) as paid_amount,
    case
      when fp.id is not null or greatest(0, coalesce(s.monthly_fee, 0) - coalesce(s.discount, 0)) = 0 then 'paid'
      else 'pending'
    end as status
  from public.students s
  left join public.fee_payments fp
    on fp.student_id = s.id and fp.fee_month = date_trunc('month', p_month)::date
  where s.is_active = true;
$$;

create or replace function public.attendance_summary(p_date date, p_class uuid default null)
returns table (
  total_active bigint,
  present_count bigint,
  absent_count bigint,
  leave_count bigint,
  unmarked_count bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  with active_students as (
    select id
    from public.students
    where is_active = true
      and (p_class is null or class_id = p_class)
  ),
  att as (
    select a.student_id, a.status
    from public.attendance a
    join active_students s on s.id = a.student_id
    where a.attendance_date = p_date
  )
  select
    (select count(*) from active_students) as total_active,
    (select count(*) from att where status = 'present') as present_count,
    (select count(*) from att where status = 'absent') as absent_count,
    (select count(*) from att where status = 'leave') as leave_count,
    greatest(
      0,
      (select count(*) from active_students) - (select count(*) from att)
    ) as unmarked_count;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_madrasa_settings_updated_at on public.madrasa_settings;
create trigger set_madrasa_settings_updated_at
  before update on public.madrasa_settings
  for each row execute function public.set_updated_at();

-- 5. Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.madrasa_settings enable row level security;
alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.attendance enable row level security;
alter table public.teacher_attendance enable row level security;
alter table public.absence_contacts enable row level security;
alter table public.sabaq_records enable row level security;
alter table public.exams enable row level security;
alter table public.exam_results enable row level security;
alter table public.timetable_entries enable row level security;
alter table public.announcements enable row level security;
alter table public.fee_payments enable row level security;
alter table public.donations enable row level security;
alter table public.expenses enable row level security;

-- RLS Policies (authenticated only; active role required)

-- profiles
create policy "profiles_select" on public.profiles for select to authenticated
  using (public.current_user_role() = 'admin' or (id = auth.uid() and is_active = true));
create policy "profiles_admin_all" on public.profiles for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- madrasa_settings
create policy "settings_select" on public.madrasa_settings for select to authenticated
  using (public.current_user_role() is not null);
create policy "settings_admin_all" on public.madrasa_settings for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- teachers
create policy "teachers_select" on public.teachers for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'teacher' and profile_id = auth.uid())
  );
create policy "teachers_admin_all" on public.teachers for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- classes
create policy "classes_select" on public.classes for select to authenticated
  using (
    public.current_user_role() in ('admin', 'accountant')
    or (public.current_user_role() = 'teacher' and id in (select public.teacher_class_ids()))
  );
create policy "classes_admin_all" on public.classes for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- students
create policy "students_select" on public.students for select to authenticated
  using (
    public.current_user_role() in ('admin', 'accountant')
    or (
      public.current_user_role() = 'teacher'
      and class_id in (select public.teacher_class_ids())
    )
  );
create policy "students_admin_all" on public.students for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- attendance
create policy "attendance_select" on public.attendance for select to authenticated
  using (
    public.current_user_role() in ('admin', 'accountant')
    or (
      public.current_user_role() = 'teacher'
      and exists (
        select 1 from public.students s
        where s.id = attendance.student_id and s.class_id in (select public.teacher_class_ids())
      )
    )
  );
create policy "attendance_admin_all" on public.attendance for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
create policy "attendance_teacher_insert" on public.attendance for insert to authenticated
  with check (
    public.current_user_role() = 'teacher'
    and exists (
      select 1 from public.students s
      where s.id = attendance.student_id and s.class_id in (select public.teacher_class_ids())
    )
  );
create policy "attendance_teacher_update" on public.attendance for update to authenticated
  using (
    public.current_user_role() = 'teacher'
    and exists (
      select 1 from public.students s
      where s.id = attendance.student_id and s.class_id in (select public.teacher_class_ids())
    )
  )
  with check (
    public.current_user_role() = 'teacher'
    and exists (
      select 1 from public.students s
      where s.id = attendance.student_id and s.class_id in (select public.teacher_class_ids())
    )
  );

-- teacher_attendance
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
create policy "teacher_attendance_admin_all" on public.teacher_attendance for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- absence_contacts
create policy "absence_contacts_select" on public.absence_contacts for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'teacher'
      and exists (
        select 1 from public.students s
        where s.id = absence_contacts.student_id and s.class_id in (select public.teacher_class_ids())
      )
    )
  );
create policy "absence_contacts_admin_all" on public.absence_contacts for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
create policy "absence_contacts_teacher_insert" on public.absence_contacts for insert to authenticated
  with check (
    public.current_user_role() = 'teacher'
    and exists (
      select 1 from public.students s
      where s.id = absence_contacts.student_id and s.class_id in (select public.teacher_class_ids())
    )
  );

-- sabaq_records
create policy "sabaq_admin_all" on public.sabaq_records for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
create policy "sabaq_teacher_all" on public.sabaq_records for all to authenticated
  using (
    public.current_user_role() = 'teacher'
    and exists (
      select 1 from public.students s
      where s.id = sabaq_records.student_id and s.class_id in (select public.teacher_class_ids())
    )
  )
  with check (
    public.current_user_role() = 'teacher'
    and exists (
      select 1 from public.students s
      where s.id = sabaq_records.student_id and s.class_id in (select public.teacher_class_ids())
    )
  );

-- exams
create policy "exams_admin_all" on public.exams for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
create policy "exams_teacher_all" on public.exams for all to authenticated
  using (public.current_user_role() = 'teacher' and class_id in (select public.teacher_class_ids()))
  with check (public.current_user_role() = 'teacher' and class_id in (select public.teacher_class_ids()));

-- exam_results
create policy "exam_results_admin_all" on public.exam_results for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
create policy "exam_results_teacher_all" on public.exam_results for all to authenticated
  using (
    public.current_user_role() = 'teacher'
    and exists (
      select 1 from public.exams e
      where e.id = exam_results.exam_id and e.class_id in (select public.teacher_class_ids())
    )
  )
  with check (
    public.current_user_role() = 'teacher'
    and exists (
      select 1 from public.exams e
      where e.id = exam_results.exam_id and e.class_id in (select public.teacher_class_ids())
    )
  );

-- timetable_entries
create policy "timetable_select" on public.timetable_entries for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'teacher'
      and class_id in (select public.teacher_class_ids())
    )
  );
create policy "timetable_admin_all" on public.timetable_entries for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- announcements
create policy "announcements_select" on public.announcements for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'teacher' and audience in ('all', 'teachers'))
    or (public.current_user_role() = 'accountant' and audience = 'all')
  );
create policy "announcements_admin_all" on public.announcements for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- fee_payments
create policy "fee_payments_admin_all" on public.fee_payments for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
create policy "fee_payments_accountant_select" on public.fee_payments for select to authenticated
  using (public.current_user_role() = 'accountant');
create policy "fee_payments_accountant_insert" on public.fee_payments for insert to authenticated
  with check (public.current_user_role() = 'accountant');
create policy "fee_payments_accountant_update" on public.fee_payments for update to authenticated
  using (public.current_user_role() = 'accountant')
  with check (public.current_user_role() = 'accountant');

-- donations
create policy "donations_admin_all" on public.donations for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
create policy "donations_accountant_select" on public.donations for select to authenticated
  using (public.current_user_role() = 'accountant');
create policy "donations_accountant_insert" on public.donations for insert to authenticated
  with check (public.current_user_role() = 'accountant');
create policy "donations_accountant_update" on public.donations for update to authenticated
  using (public.current_user_role() = 'accountant')
  with check (public.current_user_role() = 'accountant');

-- expenses
create policy "expenses_admin_all" on public.expenses for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
create policy "expenses_accountant_select" on public.expenses for select to authenticated
  using (public.current_user_role() = 'accountant');
create policy "expenses_accountant_insert" on public.expenses for insert to authenticated
  with check (public.current_user_role() = 'accountant');
create policy "expenses_accountant_update" on public.expenses for update to authenticated
  using (public.current_user_role() = 'accountant')
  with check (public.current_user_role() = 'accountant');

-- 6. Storage Buckets
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('student-photos', 'student-photos', false, 2097152),
  ('madrasa-assets', 'madrasa-assets', true, 2097152)
on conflict (id) do nothing;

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
create policy "student_photos_admin_write" on storage.objects for all to authenticated
  using (bucket_id = 'student-photos' and public.current_user_role() = 'admin')
  with check (bucket_id = 'student-photos' and public.current_user_role() = 'admin');

create policy "madrasa_assets_public_read" on storage.objects for select to public
  using (bucket_id = 'madrasa-assets');
create policy "madrasa_assets_admin_write" on storage.objects for all to authenticated
  using (bucket_id = 'madrasa-assets' and public.current_user_role() = 'admin')
  with check (bucket_id = 'madrasa-assets' and public.current_user_role() = 'admin');

-- 7. Seed Data (ONLY 1 madrasa_settings row and 4 classes per 05_Backend_Schema.md)
insert into public.madrasa_settings (
  id,
  madrasa_name,
  logo_url,
  address,
  phone,
  country_code,
  wa_absent_template,
  wa_fee_template,
  language,
  theme
) values (
  1,
  'Markazi Eidgah Sharif',
  '/logo/logo-full-color.png',
  '',
  '',
  '92',
  'Assalamu alaikum {father} sahab. Aap ka bacha {student} ({class}) aaj {date} ko {madrasa} mein ghair hazir hai. Barae meherbani khairiyat ki ittila dein.',
  'Assalamu alaikum {father} sahab. {student} ki {month} ki fees Rs {amount} baqaya hai. Barae meherbani ada farma dein. Jazakallah. - {madrasa}',
  'ur',
  'light'
) on conflict (id) do nothing;

insert into public.classes (name) values
  ('Hifz'),
  ('Nazra'),
  ('Nazira'),
  ('Dars-e-Nizami')
on conflict (name) do nothing;


-- 8. Restrict direct RPC execution of trigger-only and privileged functions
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


-- 9. One-time initial administrator bootstrap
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
  if p_token is null or length(p_token) > 200 then return false; end if;
  perform pg_advisory_xact_lock(8675309);
  if exists (select 1 from public.profiles where role = 'admin') then return false; end if;
  update public.initial_admin_setup_tokens
  set consumed_at = now()
  where id = true and token_hash = md5(p_token) and consumed_at is null;
  return found;
end;
$$;
revoke all on function public.consume_initial_admin_setup_token(text) from public, anon, authenticated;
grant execute on function public.consume_initial_admin_setup_token(text) to service_role;


-- Validate the one-time bootstrap code before sending any invitation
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


-- 10. Foreign-key indexes for join and cascade performance
create index if not exists idx_absence_contacts_contacted_by on public.absence_contacts (contacted_by);
create index if not exists idx_absence_contacts_student_id on public.absence_contacts (student_id);
create index if not exists idx_announcements_created_by on public.announcements (created_by);
create index if not exists idx_attendance_marked_by on public.attendance (marked_by);
create index if not exists idx_classes_teacher_id on public.classes (teacher_id);
create index if not exists idx_donations_created_by on public.donations (created_by);
create index if not exists idx_exam_results_student_id on public.exam_results (student_id);
create index if not exists idx_exams_class_id on public.exams (class_id);
create index if not exists idx_expenses_created_by on public.expenses (created_by);
create index if not exists idx_fee_payments_received_by on public.fee_payments (received_by);
create index if not exists idx_sabaq_records_recorded_by on public.sabaq_records (recorded_by);
create index if not exists idx_teachers_profile_id on public.teachers (profile_id);
create index if not exists idx_timetable_entries_teacher_id on public.timetable_entries (teacher_id);


-- Only the Edge Function's service role may manage one-time setup codes
create policy "initial_admin_setup_service_role_only"
on public.initial_admin_setup_tokens
for all
to service_role
using (true)
with check (true);
