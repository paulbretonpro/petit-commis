-- Leaving a household, and the list of its members.

-- Members of the caller's household, with their email: everyone in a
-- household sees who they share it with
create or replace function public.household_member_profiles()
returns table (
  user_id uuid,
  email text,
  role public."HouseholdRole",
  joined_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, u.email::text, m.role, m.joined_at
  from public.household_members m
  join auth.users u on u.id = m.user_id
  where m.household_id = public.current_household_id()
  order by m.joined_at;
$$;

-- The caller leaves their shared household and starts again alone, in a new
-- empty household. Recipes, planning, shopping lists and invitations stay
-- with the household: the other members lose nothing.
create or replace function public.leave_household()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_old_id uuid;
  v_new_id uuid;
begin
  if v_user_id is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  v_old_id := public.current_household_id();

  -- Serialise with joins into the same household
  perform 1 from public.households h where h.id = v_old_id for update;

  if (
    select count(*) from public.household_members m
    where m.household_id = v_old_id
  ) < 2 then
    raise exception 'already alone in the household' using errcode = '22023';
  end if;

  delete from public.household_members m where m.user_id = v_user_id;

  insert into public.households (name, created_by)
  values ('Mon foyer', v_user_id)
  returning id into v_new_id;

  insert into public.household_members (household_id, user_id, role)
  values (v_new_id, v_user_id, 'owner');

  return v_new_id;
end;
$$;

revoke execute on function public.household_member_profiles() from public, anon;
revoke execute on function public.leave_household() from public, anon;
grant execute on function public.household_member_profiles() to authenticated;
grant execute on function public.leave_household() to authenticated;
