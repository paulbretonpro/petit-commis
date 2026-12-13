# Tests E2E

Playwright tests run against a **local** Supabase started with the Supabase
CLI (Docker required). They create and delete users and data, so the helpers
refuse any Supabase URL that is not local: they never touch production.

## Run them locally

```bash
npx supabase start            # applies supabase/migrations + supabase/seed.sql
eval "$(npx supabase status -o env --override-name api.url=SUPABASE_URL --override-name auth.anon_key=SUPABASE_KEY --override-name auth.service_role_key=SUPABASE_SERVICE_KEY | grep '^SUPABASE_')"
export SUPABASE_URL SUPABASE_KEY SUPABASE_SERVICE_KEY
npm run build
npx playwright install chromium   # first time only
npm run test:e2e
```

`npx supabase db reset` rebuilds the local database from the migrations.

## What is covered

- `login.spec.ts`: redirect to `/login`, wrong password
- `recipes.spec.ts`: recipe creation, incomplete form
- `planning.spec.ts`: add a recipe to the planning, then build a shopping list
- `household-rls.spec.ts`: another account cannot read or plan a personal recipe

The test users are created by `global-setup.ts`; recipes with ingredients are
inserted with the service role (`support/supabase.ts`) because the form has no
ingredient picker.
