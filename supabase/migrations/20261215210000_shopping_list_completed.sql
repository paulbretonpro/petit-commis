-- A shopping list can be closed once everything is in the cart: it stays
-- on the list page, marked as done, and can be reopened.

alter table public.shopping_list
  add column if not exists completed_at timestamptz;
