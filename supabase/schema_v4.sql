-- Run after schema_v3.sql. Stops anyone changing their OWN role or status.
create or replace function protect_own_role() returns trigger language plpgsql as $$
begin
  if auth.uid() = old.id and (new.role is distinct from old.role or new.status is distinct from old.status) then
    raise exception 'You cannot change your own role or status.';
  end if;
  return new;
end $$;
create trigger protect_own_role before update on profiles for each row execute function protect_own_role();
