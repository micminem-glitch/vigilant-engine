-- Run AFTER schema.sql. Adds what the new admin dashboard needs.

alter table announcements add column category text not null default 'Academics'
  check (category in ('Academics','Admissions','Sports'));

create table events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  location text,
  starts_at timestamptz not null,
  created_by uuid references profiles(id)
);
create table teacher_attendance (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles(id) on delete cascade,
  date date not null default current_date,
  status text not null check (status in ('P','L','A')),
  unique (teacher_id, date)
);

alter table events enable row level security;
alter table teacher_attendance enable row level security;
create policy "read events" on events for select to authenticated using (true);
create policy "admin writes events" on events for all to authenticated using (my_role()='admin') with check (my_role()='admin');
create policy "admin teacher attendance" on teacher_attendance for all to authenticated using (my_role()='admin') with check (my_role()='admin');
create policy "teacher sees own attendance" on teacher_attendance for select to authenticated using (teacher_id = auth.uid());

-- Optional sample content so the dashboard is not empty. Delete these rows later from the Table Editor.
insert into events (title, location, starts_at) values
 ('Teacher meeting','Room 601', date_trunc('day', now()) + interval '10 hours'),
 ('Campus tour','Campus', date_trunc('day', now()) + interval '11 hours'),
 ('Parent meeting','Room 601', date_trunc('day', now()) + interval '12 hours'),
 ('Guest lecture','Main hall', date_trunc('day', now()) + interval '13 hours');
insert into announcements (title, body, category) values
 ('Guest lecture on fine arts','A guest lecture on fine arts is open to all grades this Friday in the main hall.','Academics'),
 ('Inter-house football trials','Trials start Monday after school. Bring boots and a water bottle.','Sports'),
 ('Admissions open for next term','Applications close on 15 December. Forms are at the front office.','Admissions');
