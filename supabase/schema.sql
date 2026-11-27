-- Run this once in Supabase: SQL Editor > New query > paste > Run.

create table classes (id uuid primary key default gen_random_uuid(), name text not null unique);
create table subjects (id uuid primary key default gen_random_uuid(), name text not null unique);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role in ('admin','teacher','student')),
  class_id uuid references classes(id),
  created_at timestamptz default now()
);
create table teacher_classes (
  teacher_id uuid references profiles(id) on delete cascade,
  class_id uuid references classes(id) on delete cascade,
  primary key (teacher_id, class_id)
);
create table attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  class_id uuid not null references classes(id),
  date date not null default current_date,
  status text not null check (status in ('P','L','A')),
  marked_by uuid references profiles(id),
  unique (student_id, class_id, date)
);
create table marks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  subject_id uuid not null references subjects(id),
  term text not null,
  score numeric not null check (score between 0 and 100)
);
create table announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text not null,
  created_by uuid references profiles(id), created_at timestamptz default now()
);

-- New sign-ups always start as students. Only an admin can change a role.
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create function my_role() returns text language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;
create function teaches(c uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from teacher_classes where teacher_id = auth.uid() and class_id = c) $$;

alter table classes enable row level security;  alter table subjects enable row level security;
alter table profiles enable row level security; alter table teacher_classes enable row level security;
alter table attendance enable row level security; alter table marks enable row level security;
alter table announcements enable row level security;

-- Everyone signed in can read classes, subjects and announcements.
create policy "read classes" on classes for select to authenticated using (true);
create policy "read subjects" on subjects for select to authenticated using (true);
create policy "read announcements" on announcements for select to authenticated using (true);
create policy "admin writes classes" on classes for all to authenticated using (my_role()='admin') with check (my_role()='admin');
create policy "admin writes subjects" on subjects for all to authenticated using (my_role()='admin') with check (my_role()='admin');
create policy "admin writes announcements" on announcements for all to authenticated using (my_role()='admin') with check (my_role()='admin');

-- Profiles: you see yourself; teachers see students; admins see and edit everyone.
create policy "own profile" on profiles for select to authenticated using (id = auth.uid());
create policy "teachers see students" on profiles for select to authenticated using (my_role()='teacher' and role='student');
create policy "admin all profiles" on profiles for all to authenticated using (my_role()='admin') with check (my_role()='admin');
create policy "teacher classes read" on teacher_classes for select to authenticated using (teacher_id = auth.uid() or my_role()='admin');
create policy "admin teacher classes" on teacher_classes for all to authenticated using (my_role()='admin') with check (my_role()='admin');

-- Attendance: students read their own; teachers manage only the classes they teach; admins everything.
create policy "student own attendance" on attendance for select to authenticated using (student_id = auth.uid());
create policy "teacher attendance" on attendance for all to authenticated using (my_role()='teacher' and teaches(class_id)) with check (my_role()='teacher' and teaches(class_id));
create policy "admin attendance" on attendance for all to authenticated using (my_role()='admin') with check (my_role()='admin');

-- Marks: students read their own; teachers and admins manage.
create policy "student own marks" on marks for select to authenticated using (student_id = auth.uid());
create policy "staff marks" on marks for all to authenticated using (my_role() in ('teacher','admin')) with check (my_role() in ('teacher','admin'));

-- Sample data
insert into classes (name) values ('Grade 5'),('Grade 6'),('Grade 7');
insert into subjects (name) values ('Mathematics'),('Physics'),('Biology'),('Language'),('History');
