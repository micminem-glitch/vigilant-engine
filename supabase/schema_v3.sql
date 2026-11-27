-- Run AFTER schema.sql and schema_v2.sql. Adds sign-up with admin approval.

alter table profiles add column status text not null default 'active'
  check (status in ('pending','active','rejected'));          -- existing accounts stay active
alter table profiles add column requested_role text
  check (requested_role in ('admin','teacher','student'));

-- Every new sign-up starts as a PENDING student. The role they ask for is only a request.
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare r text := new.raw_user_meta_data->>'requested_role';
begin
  insert into profiles (id, full_name, role, status, requested_role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'student', 'pending',
          case when r in ('admin','teacher','student') then r else 'student' end);
  return new;
end $$;

-- Pending and rejected accounts get no role, so every staff policy denies them.
create or replace function my_role() returns text language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() and status = 'active' $$;
