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

test('sur mobile, sélectionner les jours du planning pour créer la liste de courses', async ({
  page,
}) => {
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

  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  await expect(
    page.getByText('Choisissez les jours de la liste de courses')
  ).toBeVisible()

  // Tapping the day card selects it instead of opening the day editor
  await page.getByText(recipeName).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Terminer (1)' })).toBeVisible()

  // Tapping it again unselects it, the checkbox selects it back
  await page.getByText(recipeName).click()
  await expect(
    page.getByRole('button', { name: 'Terminer', exact: true })
  ).toBeVisible()
  const [, month, day] = isoDate(0).split('-').map(Number)
  await page
    .getByRole('checkbox', { name: `Sélectionner le ${day}/${month}` })
    .click()

  await page.getByRole('button', { name: 'Terminer (1)' }).click()
  await expect(page).toHaveURL(/\/shopping-list$/)
  // The newest list carries the « Dernière » badge
  await page
    .getByRole('main')
    .getByRole('link')
    .filter({ hasText: 'Dernière' })
    .click()
  await expect(page.getByText('Pâtes', { exact: true })).toBeVisible()
})
