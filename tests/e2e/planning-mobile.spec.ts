import { devices, expect, test } from '@playwright/test'
import { loginAs } from './support/auth'
import {
  createRecipeWithIngredients,
  createTestUser,
  getHouseholdId,
  isoDate,
  planMeal,
} from './support/supabase'

// The app picks the mobile week view from the user agent
test.use({
  userAgent: devices['iPhone 13'].userAgent,
  viewport: devices['iPhone 13'].viewport,
  hasTouch: true,
  storageState: { cookies: [], origins: [] },
})

test('sur mobile, toucher un jour ouvre son édition', async ({ page }) => {
  const user = await createTestUser('planning-mobile')
  const householdId = await getHouseholdId(user.id)
  const recipeName = `Mobile ${Date.now()}`
  const recipe = await createRecipeWithIngredients(user.id, recipeName)
  // Today is always in the week shown when the planning opens
  await planMeal({
    userId: user.id,
    householdId,
    date: isoDate(0),
    type: 0,
    recipeId: recipe.id,
  })

  await loginAs(page, user)
  await page.goto('/planning')
  await expect(page.getByText(recipeName)).toBeVisible()

  // No shopping list creation from the planning anymore
  await expect(
    page.getByRole('button', { name: 'Créer', exact: true })
  ).toHaveCount(0)

  await page.getByText(recipeName).click()
  await expect(page.getByRole('dialog', { name: 'Modifier' })).toBeVisible()
})

test('sur mobile, ajouter un repas le midi et le soir', async ({
  page,
  context,
}) => {
  const user = await createTestUser('planning-ajout')
  const lunchName = `Midi ${Date.now()}`
  const dinnerName = `Dîner ${Date.now()}`
  await createRecipeWithIngredients(user.id, lunchName)
  await createRecipeWithIngredients(user.id, dinnerName)

  await loginAs(page, user)
  await page.goto('/planning')
  await expect(page.getByText('Aucun repas prévu cette semaine')).toBeVisible()
  await page.waitForLoadState('networkidle')

  // The app stays open while a new deployment replaces the build files:
  // touching a day must not need any of them
  await context.route('**/_nuxt/**', (route) => route.fulfill({ status: 404 }))
  await page.getByText("Aujourd'hui").click()

  const drawer = page.getByRole('dialog', { name: 'Modifier' })
  for (const [meal, name] of [
    ['Midi', lunchName],
    ['Soir', dinnerName],
  ] as const) {
    const slot = drawer.locator('div.rounded').filter({
      has: page.getByText(meal, { exact: true }),
    })
    // Every recipe is offered, without typing a search first
    await slot.getByText('Ajouter une recette').click()
    await page.getByRole('option', { name }).click()
    await expect(slot.getByText(name)).toBeVisible()
  }

  await drawer.getByRole('button', { name: 'Fermer' }).click()
  await expect(drawer).toBeHidden()
  await expect(page.getByText(lunchName)).toBeVisible()
  await expect(page.getByText(dinnerName)).toBeVisible()
})

test('sur mobile, ajouter une note à un jour', async ({ page }) => {
  const user = await createTestUser('planning-note')

  await loginAs(page, user)
  await page.goto('/planning')
  await page.getByText("Aujourd'hui").click()

  const drawer = page.getByRole('dialog', { name: 'Modifier' })
  await drawer.getByRole('button', { name: 'Ajouter une note' }).first().click()

  const noteDrawer = page.getByRole('dialog', { name: 'Ajouter une note' })
  await noteDrawer.getByPlaceholder('Note').fill('Restes de la veille')
  await noteDrawer.getByRole('button', { name: 'Confirmer' }).click()
  await expect(noteDrawer).toBeHidden()

  await expect(drawer.getByText('Restes de la veille')).toBeVisible()
  await drawer.getByRole('button', { name: 'Fermer' }).click()
  await expect(drawer).toBeHidden()
  await expect(page.getByText('Restes de la veille')).toBeVisible()
})

test('sur mobile, naviguer entre les semaines', async ({ page }) => {
  const user = await createTestUser('planning-semaines')

  await loginAs(page, user)
  await page.goto('/planning')
  await expect(page.getByText('Cette semaine')).toBeVisible()

  await page.getByRole('button', { name: 'Semaine suivante' }).click()
  await expect(page.getByText('Semaine prochaine')).toBeVisible()
  await page.getByRole('button', { name: 'Semaine suivante' }).click()
  await expect(page.getByText('Dans 2 semaines')).toBeVisible()

  // Touching the dates comes back to this week
  await page.getByRole('button', { name: /Revenir à cette semaine/ }).click()
  await expect(page.getByText('Cette semaine')).toBeVisible()

  await page.getByRole('button', { name: 'Semaine précédente' }).click()
  await expect(page.getByText('Semaine dernière')).toBeVisible()
})
