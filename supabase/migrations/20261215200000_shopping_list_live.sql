-- Ticks of a shopping list are saved, so every member of the household sees
-- the same list, and the lines are sent live through Supabase Realtime.

alter table public.shopping_list_recipe
  add column if not exists checked boolean not null default false;

-- Realtime sends the changes of this table to the members who have the list
-- open. RLS still applies: a member only receives the lines of their
-- household's lists (deletes only carry the line id).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'shopping_list_recipe'
  ) then
    alter publication supabase_realtime add table public.shopping_list_recipe;
  end if;
end;
$$;
