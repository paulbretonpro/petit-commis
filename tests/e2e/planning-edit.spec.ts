import { expect, test, type Page } from '@playwright/test'
import { loginAs } from './support/auth'
import {
  createRecipeWithIngredients,
  createTestUser,
  getPersonalHouseholdId,
  isoDate,
  planMeal,
} from './support/supabase'

// A user of its own: these tests change the planning of today
test.use({ storageState: { cookies: [], origins: [] } })

/** The cell of today in the desktop planning */
const todayCell = (page: Page) =>
  page.locator('div.cursor-pointer').filter({
    has: page.locator('.text-primary', {
      hasText: new RegExp(`^${Number(isoDate().slice(8))}$`),
    }),
  })

test('ajouter une note au planning', async ({ page }) => {
  const user = await createTestUser('note')
  await loginAs(page, user)

  await page.goto('/planning')
  await expect(page.getByText('Aucun repas prévu ce mois-ci')).toBeVisible()
  await todayCell(page).click()

  const modal = page.getByRole('dialog', { name: 'Modifier' })
  const lunch = modal.locator('div.rounded').filter({ hasText: 'Midi' })
  await lunch.getByRole('button').last().click()

  const noteModal = page.getByRole('dialog', { name: 'Ajouter une note' })
  await noteModal.getByPlaceholder('Note').fill('Restes de la veille')
  await noteModal.getByRole('button', { name: 'Confirmer' }).click()
  await expect(noteModal).toBeHidden()

  await expect(modal.getByText('Restes de la veille')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(todayCell(page).getByText('Restes de la veille')).toBeVisible()
})

test('retirer un repas du planning', async ({ page }) => {
  const user = await createTestUser('retirer')
  const name = `Repas retiré ${Date.now()}`
  const recipe = await createRecipeWithIngredients(user.id, name)
  await planMeal({
    userId: user.id,
    householdId: await getPersonalHouseholdId(user.id),
    date: isoDate(),
    type: 1,
    recipeId: recipe.id,
  })
  await loginAs(page, user)

  await page.goto('/planning')
  await expect(todayCell(page).getByText(name)).toBeVisible()
  await todayCell(page).click()

  const modal = page.getByRole('dialog', { name: 'Modifier' })
  const dinner = modal.locator('div.rounded').filter({ hasText: 'Soir' })
  await expect(dinner.getByText(name)).toBeVisible()
  // Boutons du repas : note puis suppression
  await dinner.getByRole('button').last().click()

  await expect(dinner.getByText(name)).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(todayCell(page).getByText(name)).toHaveCount(0)
})

test("le menu du jour s'affiche sur l'accueil", async ({ page }) => {
  const user = await createTestUser('accueil')
  const name = `Menu du jour ${Date.now()}`
  const recipe = await createRecipeWithIngredients(user.id, name)
  await planMeal({
    userId: user.id,
    householdId: await getPersonalHouseholdId(user.id),
    date: isoDate(),
    type: 0,
    recipeId: recipe.id,
  })

  await loginAs(page, user)
  await expect(page.getByText(name).first()).toBeVisible()
})
