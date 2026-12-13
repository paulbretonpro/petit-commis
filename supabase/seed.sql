-- Reference data for local development and the E2E tests.
-- Test users are created by the Playwright global setup (tests/e2e).

insert into public.categories (id, name)
overriding system value
values
  (1, 'petit déjeuner'),
  (2, 'apéro'),
  (3, 'goûter'),
  (4, 'plat'),
  (5, 'entrée'),
  (6, 'dessert'),
  (7, 'salade'),
  (8, 'sauce')
on conflict (id) do nothing;

insert into public.ingredients (name)
values
  ('Beurre'),
  ('Farine'),
  ('Lait'),
  ('Oeuf'),
  ('Pâtes'),
  ('Poulet'),
  ('Riz'),
  ('Sucre'),
  ('Tomate');

insert into public.unit_conversions (ingredient_id, from_unit, to_unit, factor)
values
  (null, 'kg', 'g', 1000),
  (null, 'g', 'g', 1),
  (null, 'l', 'ml', 1000),
  (null, 'cl', 'ml', 10),
  (null, 'ml', 'ml', 1),
  (null, 'c.a.c', 'g', 5),
  (null, 'c.a.s', 'g', 15),
  (null, 'sachet', 'g', 4),
  (null, 'unité', 'g', 60);

select setval(pg_get_serial_sequence('public.categories', 'id'), 8);
