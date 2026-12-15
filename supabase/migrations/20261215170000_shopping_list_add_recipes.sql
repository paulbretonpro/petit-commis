-- Recipes can be added to a shopping list by hand, outside the planning
-- (a list created empty from the shopping list page, or any existing list).
-- Such a meal has no planning day: date and type become optional.

alter table public.shopping_list_meal alter column date drop not null;
alter table public.shopping_list_meal alter column type drop not null;

-- Adds recipes to a shopping list: each recipe is recorded as a meal without
-- a day, and its ingredients are merged into the list. An ingredient already
-- on the list with a number as quantity and a compatible unit is summed;
-- otherwise a new line is added.
create or replace function public.add_recipes_to_shopping_list(
  p_shopping_list_id bigint,
  p_recipe_ids bigint[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_household_id uuid;
  v_line record;
  v_existing record;
  v_total numeric;
  v_unit text;
begin
  select s.household_id into v_household_id
  from public.shopping_list s
  where s.id = p_shopping_list_id;

  if v_household_id is null
    or not public.is_household_member(v_household_id) then
    raise exception 'not a member of this household' using errcode = '42501';
  end if;

  -- One meal per recipe asked for, in the order given
  insert into public.shopping_list_meal (
    shopping_list_id,
    date,
    type,
    recipe_id,
    recipe_name
  )
  select p_shopping_list_id, null, null, r.id, r.name
  from unnest(p_recipe_ids) with ordinality as ids(recipe_id, position)
  join public.recipes r on r.id = ids.recipe_id
  where r.household_id = v_household_id
  order by ids.position;

  -- Same conversion as generate_and_insert_shopping_list: quantities summed
  -- in the base unit (g, ml...) of each ingredient
  for v_line in
    select
      ir.ingredient_id,
      i.name as ingredient_name,
      coalesce(uc.to_unit, ir.unit::text) as base_unit,
      sum(ir.quantity::numeric * coalesce(uc.factor, 1)) as total
    from unnest(p_recipe_ids) as ids(recipe_id)
    join public.recipes r on r.id = ids.recipe_id
    join public.ingredients_recipes ir on ir.recipe_id = r.id
    join public.ingredients i on i.id = ir.ingredient_id
    left join public.unit_conversions uc
      on uc.from_unit = ir.unit::text
      and (uc.ingredient_id = ir.ingredient_id or uc.ingredient_id is null)
    where r.household_id = v_household_id
    group by ir.ingredient_id, i.name, coalesce(uc.to_unit, ir.unit::text)
  loop
    -- A line of the same ingredient whose quantity can be summed:
    -- kg / l lines are brought back to g / ml first
    select
      sl.id,
      replace(trim(sl.quantity), ',', '.')::numeric
        * case
            when sl.unit = 'kg' and v_line.base_unit = 'g' then 1000
            when sl.unit = 'l' and v_line.base_unit = 'ml' then 1000
            else 1
          end as base_quantity
    into v_existing
    from public.shopping_list_recipe sl
    where sl.shopping_list_id = p_shopping_list_id
      and sl.ingredient_id = v_line.ingredient_id
      and replace(trim(coalesce(sl.quantity, '')), ',', '.') ~ '^[0-9]+(\.[0-9]+)?$'
      and (
        sl.unit is not distinct from v_line.base_unit
        or (sl.unit = 'kg' and v_line.base_unit = 'g')
        or (sl.unit = 'l' and v_line.base_unit = 'ml')
      )
    order by sl.id
    limit 1;

    v_total := v_line.total + coalesce(v_existing.base_quantity, 0);
    v_unit := v_line.base_unit;

    if v_unit in ('g', 'ml') and v_total >= 1000 then
      v_total := v_total / 1000.0;
      v_unit := case v_unit when 'g' then 'kg' else 'l' end;
    end if;

    if v_existing.id is not null then
      update public.shopping_list_recipe
      set quantity = round(v_total, 2)::text, unit = v_unit
      where id = v_existing.id;
    else
      insert into public.shopping_list_recipe (
        shopping_list_id,
        ingredient_id,
        ingredient_name,
        quantity,
        unit
      )
      values (
        p_shopping_list_id,
        v_line.ingredient_id,
        v_line.ingredient_name,
        round(v_total, 2)::text,
        v_unit
      );
    end if;
  end loop;
end;
$$;

revoke execute on function public.add_recipes_to_shopping_list(bigint, bigint[]) from anon;
