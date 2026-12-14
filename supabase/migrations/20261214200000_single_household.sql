-- One household per user.
--
-- There is no "personal" and "shared" space any more: a user who cooks alone
-- is the only member of their household, and joining someone else's
-- household moves them (and their data) there. This migration:
--   1. merges the personal household of every member of a shared household
--      into that shared household, then deletes the emptied personal one;
--   2. makes a planning slot unique per household instead of per user;
--   3. enforces one household per user and drops the household kind.

-- ---------------------------------------------------------------------------
-- 1. Merge personal households into the shared household of their owner
-- ---------------------------------------------------------------------------

create temporary table household_merge (
  from_id uuid primary key,
  to_id uuid not null
);

insert into household_merge (from_id, to_id)
select distinct on (personal.id) personal.id, shared_member.household_id
from public.households personal
join public.household_members personal_member
  on personal_member.household_id = personal.id
join public.household_members shared_member
  on shared_member.user_id = personal_member.user_id
join public.households shared
  on shared.id = shared_member.household_id
  and shared.kind = 'shared'
where personal.kind = 'personal'
order by personal.id, shared_member.joined_at;

-- A slot already taken in the shared household wins over the personal one
delete from public.planning p
using household_merge m, public.planning kept
where p.household_id = m.from_id
  and kept.household_id = m.to_id
  and kept.date = p.date
  and kept.type = p.type;

update public.recipes r
set household_id = m.to_id
from household_merge m
where r.household_id = m.from_id;

update public.planning p
set household_id = m.to_id
from household_merge m
where p.household_id = m.from_id;

update public.shopping_list s
set household_id = m.to_id
from household_merge m
where s.household_id = m.from_id;

delete from public.households h
using household_merge m
where h.id = m.from_id;

drop table household_merge;

-- Users left in several households (not expected): keep the oldest one
delete from public.household_members m
using public.household_members older
where older.user_id = m.user_id
  and (older.joined_at, older.household_id) < (m.joined_at, m.household_id);

-- Every household is "Mon foyer" unless it was named
update public.households
set name = 'Mon foyer'
where name = 'Mon espace';

-- ---------------------------------------------------------------------------
-- 2. Planning: one meal per slot and per household
-- ---------------------------------------------------------------------------

-- Two members could plan the same slot: keep the most recent entry
delete from public.planning p
using public.planning newer
where newer.household_id = p.household_id
  and newer.date = p.date
  and newer.type = p.type
  and newer.id > p.id;

alter table public.planning drop constraint unique_planning_entry;
alter table public.planning drop constraint planning_pkey;
alter table public.planning add constraint planning_pkey primary key (id);
alter table public.planning
  add constraint unique_planning_entry unique (household_id, date, type);

-- planning_household_id_date_idx is covered by the new unique constraint
drop index if exists public.planning_household_id_date_idx;

-- ---------------------------------------------------------------------------
-- 3. One household per user, no more kinds
-- ---------------------------------------------------------------------------

alter table public.household_members
  add constraint household_members_one_per_user unique (user_id);

-- household_members_user_id_idx is covered by the unique constraint
drop index if exists public.household_members_user_id_idx;

create or replace function public.current_household_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.household_id
  from public.household_members m
  where m.user_id = (select auth.uid());
$$;

revoke execute on function public.current_household_id() from anon;

alter table public.recipes
  alter column household_id set default public.current_household_id();
alter table public.planning
  alter column household_id set default public.current_household_id();
alter table public.shopping_list
  alter column household_id set default public.current_household_id();

-- A recipe is planned in its own household only
create or replace function public.can_plan_recipe(
  p_household_id uuid,
  p_recipe_id bigint
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_recipe_id is null
    or exists (
      select 1
      from public.recipes r
      where r.id = p_recipe_id
        and r.household_id = p_household_id
    );
$$;

-- New users start alone in their own household
create or replace function public.handle_new_user_household()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_household_id uuid;
begin
  insert into public.households (name, created_by)
  values ('Mon foyer', new.id)
  returning id into v_household_id;

  insert into public.household_members (household_id, user_id, role)
  values (v_household_id, new.id, 'owner');

  return new;
end;
$$;

drop index if exists public.households_one_personal_per_user;
drop function if exists public.personal_household_id();
drop function if exists public.shared_household_id();
alter table public.households drop column kind;
drop type public."HouseholdKind";
