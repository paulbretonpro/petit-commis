-- Meal a recipe is meant for: lunch, dinner or both. NULL = not tagged yet.
create type public."MealType" as enum ('lunch', 'dinner', 'both');

alter table public.recipes
  add column meal_type public."MealType";

-- Backfill from the planning history (planning.type: 0 = lunch, 1 = dinner).
-- Recipes never planned stay untagged.
update public.recipes r
set meal_type = case
  when p.has_lunch and p.has_dinner then 'both'::public."MealType"
  when p.has_lunch then 'lunch'::public."MealType"
  else 'dinner'::public."MealType"
end
from (
  select
    recipe_id,
    bool_or(type = 0) as has_lunch,
    bool_or(type = 1) as has_dinner
  from public.planning
  where recipe_id is not null
  group by recipe_id
) p
where p.recipe_id = r.id;
