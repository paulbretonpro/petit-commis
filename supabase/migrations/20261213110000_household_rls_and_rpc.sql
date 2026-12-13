-- Step 2 of shared households: access goes through household membership.
--
-- Until now RLS let any signed-in user read and write every row; only the API
-- filters kept accounts apart. Every policy below checks membership instead.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- True when the signed-in user can see the recipe (member of its household)
create or replace function public.can_access_recipe(p_recipe_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.recipes r
    join public.household_members m on m.household_id = r.household_id
    where r.id = p_recipe_id
      and m.user_id = (select auth.uid())
  );
$$;

-- A recipe can be planned in a household when it belongs to that household,
-- or when the planning is personal and the user can see the recipe.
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
      join public.households h on h.id = p_household_id
      where r.id = p_recipe_id
        and (
          r.household_id = p_household_id
          or (h.kind = 'personal' and public.can_access_recipe(r.id))
        )
    );
$$;

-- Recipe id from a storage path:
--   {prefix}/{recipeId}/{timestamp}.{ext}[-thumb]  (current)
--   {userId}/{recipeId}[-thumb]                    (legacy)
create or replace function public.recipe_id_from_image_path(p_name text)
returns bigint
language sql
immutable
set search_path = ''
as $$
  select nullif(
    substring(split_part(p_name, '/', 2) from '^[0-9]+'),
    ''
  )::bigint;
$$;

revoke execute on function public.can_access_recipe(bigint) from anon;
revoke execute on function public.can_plan_recipe(uuid, bigint) from anon;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

drop policy if exists authenticate_user on public.recipes;
drop policy if exists only_owned_data_update on public.recipes;
drop policy if exists only_owned_data_delete on public.recipes;

create policy recipes_household_members
  on public.recipes for all
  to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

drop policy if exists authenticate_user on public.planning;
drop policy if exists only_owned_data_update on public.planning;
drop policy if exists only_owned_data_delete on public.planning;

create policy planning_household_members
  on public.planning for all
  to authenticated
  using (public.is_household_member(household_id))
  with check (
    public.is_household_member(household_id)
    and public.can_plan_recipe(household_id, recipe_id)
  );

drop policy if exists authenticate_user on public.shopping_list;
drop policy if exists only_owned_data_update on public.shopping_list;
drop policy if exists only_owned_data_delete on public.shopping_list;

create policy shopping_list_household_members
  on public.shopping_list for all
  to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

drop policy if exists authenticate_user on public.shopping_list_recipe;

create policy shopping_list_recipe_household_members
  on public.shopping_list_recipe for all
  to authenticated
  using (
    exists (
      select 1 from public.shopping_list s
      where s.id = shopping_list_id
        and public.is_household_member(s.household_id)
    )
  )
  with check (
    exists (
      select 1 from public.shopping_list s
      where s.id = shopping_list_id
        and public.is_household_member(s.household_id)
    )
  );

drop policy if exists authenticate_user on public.steps_recipes;

create policy steps_recipes_household_members
  on public.steps_recipes for all
  to authenticated
  using (public.can_access_recipe(recipe_id))
  with check (public.can_access_recipe(recipe_id));

drop policy if exists "Enable insert for authenticated users only" on public.ingredients_recipes;

create policy ingredients_recipes_household_members
  on public.ingredients_recipes for all
  to authenticated
  using (public.can_access_recipe(recipe_id))
  with check (public.can_access_recipe(recipe_id));

-- ---------------------------------------------------------------------------
-- Storage: access to a recipe photo follows access to the recipe, wherever
-- the file sits, so moving a recipe to the household needs no file move.
-- ---------------------------------------------------------------------------

drop policy if exists "Give users access to own folder 1rpf4wn_0" on storage.objects;
drop policy if exists "Give users access to own folder 1rpf4wn_1" on storage.objects;
drop policy if exists "Give users access to own folder 1rpf4wn_2" on storage.objects;
drop policy if exists "Give users access to own folder 1rpf4wn_3" on storage.objects;
drop policy if exists "Give users authenticated access to folder 1rpf4wn_0" on storage.objects;
drop policy if exists "Give users authenticated access to folder 1rpf4wn_1" on storage.objects;
drop policy if exists "Give users authenticated access to folder 1rpf4wn_2" on storage.objects;
drop policy if exists "Give users authenticated access to folder 1rpf4wn_3" on storage.objects;

create policy recipe_images_household_members
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'recipe-images'
    and public.can_access_recipe(public.recipe_id_from_image_path(name))
  )
  with check (
    bucket_id = 'recipe-images'
    and public.can_access_recipe(public.recipe_id_from_image_path(name))
  );

-- ---------------------------------------------------------------------------
-- RPC
-- ---------------------------------------------------------------------------

drop function if exists public.generate_and_insert_shopping_list(uuid, date[]);

-- Runs as the caller: RLS checks the household membership.
create or replace function public.generate_and_insert_shopping_list(
  p_household_id uuid,
  p_dates date[]
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_shopping_list_id bigint;
begin
  if not public.is_household_member(p_household_id) then
    raise exception 'not a member of this household' using errcode = '42501';
  end if;

  insert into public.shopping_list (user_id, household_id)
  values ((select auth.uid()), p_household_id)
  returning id into new_shopping_list_id;

  insert into public.shopping_list_recipe (
    shopping_list_id,
    ingredient_id,
    ingredient_name,
    quantity,
    unit
  )
  select
    new_shopping_list_id,
    ir.ingredient_id,
    i.name,
    case
      when uc.to_unit = 'g' and sum(ir.quantity::numeric * coalesce(uc.factor, 1)) >= 1000
        then round(sum(ir.quantity::numeric * coalesce(uc.factor, 1)) / 1000.0, 2)::text
      when uc.to_unit = 'ml' and sum(ir.quantity::numeric * coalesce(uc.factor, 1)) >= 1000
        then round(sum(ir.quantity::numeric * coalesce(uc.factor, 1)) / 1000.0, 2)::text
      else round(sum(ir.quantity::numeric * coalesce(uc.factor, 1)), 2)::text
    end,
    case
      when uc.to_unit = 'g' and sum(ir.quantity::numeric * coalesce(uc.factor, 1)) >= 1000
        then 'kg'
      when uc.to_unit = 'ml' and sum(ir.quantity::numeric * coalesce(uc.factor, 1)) >= 1000
        then 'l'
      else uc.to_unit
    end
  from public.planning p
  join public.recipes r on r.id = p.recipe_id
  join public.ingredients_recipes ir on ir.recipe_id = r.id
  join public.ingredients i on i.id = ir.ingredient_id
  left join public.unit_conversions uc
    on uc.from_unit = ir.unit::text
    and (uc.ingredient_id = ir.ingredient_id or uc.ingredient_id is null)
  where p.date = any(p_dates)
    and p.household_id = p_household_id
  group by ir.ingredient_id, i.name, uc.to_unit;

  return new_shopping_list_id;
end;
$$;

drop function if exists public.get_favorite_recipes();
drop function if exists public.get_favorite_recipes(uuid);

-- Recipes planned in the caller's households (RLS applies)
create or replace function public.get_favorite_recipes()
returns table (
  id bigint,
  recipe_name text,
  category_id bigint,
  nb_persons smallint,
  category_name text,
  data date
)
language sql
stable
security invoker
set search_path = ''
as $$
  select distinct r.id, r.name, r.category_id, r.nb_persons, c.name, p.date
  from public.planning p
  join public.recipes r on r.id = p.recipe_id
  join public.categories c on c.id = r.category_id
  order by p.date
  limit 6;
$$;

revoke execute on function public.generate_and_insert_shopping_list(uuid, date[]) from anon;
revoke execute on function public.get_favorite_recipes() from anon;
