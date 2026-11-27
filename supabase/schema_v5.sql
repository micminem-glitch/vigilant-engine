-- Run after schema_v4.sql. Adds Messages, Timetable and the Reports function.

-- A name list everyone signed in can use (names and roles only, nothing private).
create or replace function directory() returns table (id uuid, full_name text, role text)
language sql stable security definer set search_path = public as
$$ select p.id, p.full_name, p.role from profiles p where p.status = 'active' and exists (select 1 from profiles me where me.id = auth.uid() and me.status = 'active') $$;

create or replace function recipient_is_staff(uid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = uid and status = 'active' and role in ('admin','teacher')) $$;

-- Messages
create table messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references profiles(id) default auth.uid(),
  recipient_id uuid not null references profiles(id),
  subject text not null,
  body text not null,
  created_at timestamptz default now(),
  read_at timestamptz
);
alter table messages enable row level security;
create policy "read own messages" on messages for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());
-- Staff can message anyone. Students can only message staff.
create policy "send messages" on messages for insert to authenticated
  with check (sender_id = auth.uid() and my_role() is not null and (my_role() in ('admin','teacher') or recipient_is_staff(recipient_id)));
create or replace function mark_read(msg uuid) returns void language sql security definer set search_path = public as
$$ update messages set read_at = now() where id = msg and recipient_id = auth.uid() and read_at is null $$;

-- Timetable
create table timetable (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  teacher_id uuid references profiles(id) on delete set null,
  weekday int not null check (weekday between 1 and 5),
  starts time not null,
  ends time not null,
  room text
);
alter table timetable enable row level security;
create policy "read timetable" on timetable for select to authenticated using (true);
create policy "admin writes timetable" on timetable for all to authenticated using (my_role() = 'admin') with check (my_role() = 'admin');

-- Attendance report (admins see every class, teachers only the classes they teach)
create or replace function attendance_report(p_from date, p_to date, p_class uuid default null)
returns table (student_id uuid, full_name text, class_name text, present bigint, leave bigint, absent bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, c.name,
    count(*) filter (where a.status = 'P'), count(*) filter (where a.status = 'L'), count(*) filter (where a.status = 'A')
  from attendance a join profiles p on p.id = a.student_id join classes c on c.id = a.class_id
  where my_role() in ('admin','teacher') and a.date between p_from and p_to
    and (p_class is null or a.class_id = p_class) and (my_role() = 'admin' or teaches(a.class_id))
  group by p.id, p.full_name, c.name order by p.full_name $$;
