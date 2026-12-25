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
