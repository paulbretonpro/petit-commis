-- Any member can name their household ("Créer un foyer" asks for a name)
create or replace function public.rename_household(p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
begin
  if (select auth.uid()) is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  if length(v_name) < 1 or length(v_name) > 40 then
    raise exception 'household name must be 1 to 40 characters'
      using errcode = '22023';
  end if;

  update public.households h
  set name = v_name
  where h.id = public.current_household_id();
end;
$$;

revoke execute on function public.rename_household(text) from public, anon;
grant execute on function public.rename_household(text) to authenticated;
