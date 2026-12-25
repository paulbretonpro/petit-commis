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

- `login.spec.ts`: redirect to `/login`, wrong password, sign out
- `recipes.spec.ts`: recipe creation, incomplete form
- `recipes-manage.spec.ts`: search by name, edit, delete a planned recipe
- `planning.spec.ts`: add a recipe to the planning from its page
- `planning-mobile.spec.ts`: on a phone, tapping a day of the week view opens its editor, add a lunch, a dinner (even after a new deployment) and a note from its drawer
- `planning-edit.spec.ts`: add a note, remove a meal, today's menu on the home page
- `shopping-list.spec.ts`: meals card above the list, tick and remove an ingredient, ticks saved and shared live between two screens, finish a list once everything is ticked and reopen it, add lines by hand, create an empty list and add a recipe to it, delete a list from its menu
- `new-version.spec.ts`: message shown when a new version is online or a build file is gone, reload button, version number on the profile page
- `household-rls.spec.ts`: another account cannot read or plan a recipe of a household it is not in
- `household-shared.spec.ts`: household recipes and planning shared between members, one meal per slot, only the author deletes
- `household-invites.spec.ts`: join a household with an invitation code (data moves along), expired codes, attempt limit, members of a shared household cannot join another
- `household-settings.spec.ts`: create a household and join it from the settings, join link through the login, leave a household (its recipes stay)

The main test users are created by `global-setup.ts`; tests that change the planning or households create a user of their own (`createTestUser`), and every `e2e-*` user is wiped at the next run; recipes with ingredients are
inserted with the service role (`support/supabase.ts`) because the form has no
ingredient picker.
