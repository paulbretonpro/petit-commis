-- Households ("espaces"): every user has a personal household, and can also
-- belong to one shared household. Recipes, planning and shopping lists belong
-- to a household instead of a single user.
--
-- This migration only adds the structure and backfills existing data. The API
-- still filters on owner_id / user_id, and RLS is tightened in a later
-- migration, so the app behaves exactly as before.

create type public."HouseholdKind" as enum ('personal', 'shared');
create type public."HouseholdRole" as enum ('owner', 'member');

create table public.households (
  id uuid primary key default gen_random_uuid(),
  kind public."HouseholdKind" not null,
  name text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- One personal household per user
create unique index households_one_personal_per_user
  on public.households (created_by)
  where kind = 'personal';

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public."HouseholdRole" not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create index household_members_user_id_idx on public.household_members (user_id);

-- Helpers used by RLS policies and defaults. SECURITY DEFINER so policies on
-- household_members do not recurse into themselves.

create or replace function public.is_household_member(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members m
    where m.household_id = p_household_id
      and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.personal_household_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select h.id
  from public.households h
  join public.household_members m on m.household_id = h.id
  where h.kind = 'personal'
    and m.user_id = (select auth.uid())
  limit 1;
$$;

create or replace function public.shared_household_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select h.id
  from public.households h
  join public.household_members m on m.household_id = h.id
  where h.kind = 'shared'
    and m.user_id = (select auth.uid())
  limit 1;
$$;

revoke execute on function public.is_household_member(uuid) from anon;
revoke execute on function public.personal_household_id() from anon;
revoke execute on function public.shared_household_id() from anon;

-- Personal household for every new user
create or replace function public.handle_new_user_household()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_household_id uuid;
begin
  insert into public.households (kind, name, created_by)
  values ('personal', 'Mon espace', new.id)
  returning id into v_household_id;

  insert into public.household_members (household_id, user_id, role)
  values (v_household_id, new.id, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created_household
  after insert on auth.users
  for each row execute function public.handle_new_user_household();

-- RLS: members can read their households and the other members.
-- Writes go through migrations / SECURITY DEFINER functions only.
alter table public.households enable row level security;
alter table public.household_members enable row level security;

create policy households_select_members
  on public.households for select
  to authenticated
  using (public.is_household_member(id));

create policy household_members_select_members
  on public.household_members for select
  to authenticated
  using (public.is_household_member(household_id));

-- Backfill: a personal household for every existing user
with created as (
  insert into public.households (kind, name, created_by)
  select 'personal', 'Mon espace', u.id
  from auth.users u
  returning id, created_by
)
insert into public.household_members (household_id, user_id, role)
select id, created_by, 'owner'
from created;

-- Backfill: the shared household of the two users who already cook together
-- (skipped on a fresh database, such as local Supabase or CI, where these
-- users do not exist)
with shared as (
  insert into public.households (kind, name, created_by)
  select 'shared', 'Notre foyer', u.id
  from auth.users u
  where u.id = '3081af19-6b8d-43b5-8b7a-4f40f29f1cbe'
  returning id
)
insert into public.household_members (household_id, user_id, role)
select shared.id, u.id, 'owner'
from shared
cross join auth.users u
where u.id in (
  '3081af19-6b8d-43b5-8b7a-4f40f29f1cbe',
  '7fbbd708-f2e0-49bb-a1c7-12cc9c435a3d'
);

-- household_id on shared data. New rows default to the author's personal
-- household until the API sets it explicitly.
alter table public.recipes
  add column household_id uuid
  default public.personal_household_id()
  references public.households (id) on delete restrict;

alter table public.planning
  add column household_id uuid
  default public.personal_household_id()
  references public.households (id) on delete restrict;

alter table public.shopping_list
  add column household_id uuid
  default public.personal_household_id()
  references public.households (id) on delete restrict;

-- Recipes go to the author's shared household when there is one,
-- otherwise to their personal household
update public.recipes r
set household_id = coalesce(
  (
    select h.id
    from public.households h
    join public.household_members m on m.household_id = h.id
    where h.kind = 'shared' and m.user_id = r.owner_id
    limit 1
  ),
  (
    select h.id
    from public.households h
    where h.kind = 'personal' and h.created_by = r.owner_id
  )
);

-- Existing planning and shopping lists stay personal
update public.planning p
set household_id = h.id
from public.households h
where h.kind = 'personal' and h.created_by = p.user_id;

update public.shopping_list s
set household_id = h.id
from public.households h
where h.kind = 'personal' and h.created_by = s.user_id;

alter table public.recipes alter column household_id set not null;
alter table public.planning alter column household_id set not null;
alter table public.shopping_list alter column household_id set not null;

create index recipes_household_id_idx on public.recipes (household_id);
create index planning_household_id_date_idx on public.planning (household_id, date);
create index shopping_list_household_id_idx on public.shopping_list (household_id);
