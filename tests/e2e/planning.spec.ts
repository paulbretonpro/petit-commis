import { expect, test } from '@playwright/test'
import {
  createRecipeWithIngredients,
  E2E_USER,
  getUserId,
} from './support/supabase'

test('ajouter une recette au planning puis générer la liste de courses', async ({
  page,
}) => {
  const name = `Pâtes tomate E2E ${Date.now()}`
  const userId = await getUserId(E2E_USER.email)
  const recipe = await createRecipeWithIngredients(userId, name)

  // Ajout au planning depuis la fiche recette (aujourd'hui, midi)
  await page.goto(`/recipes/${recipe.id}`)
  await expect(page.getByText(name, { exact: true })).toBeVisible()

  // Bouton icône sans libellé, juste après le bouton retour
  await page.getByRole('main').getByRole('button').nth(1).click()
  const modal = page.getByRole('dialog', { name: 'Ajouter au planning' })
  await expect(modal).toBeVisible()
  await modal.getByText('Midi', { exact: true }).click()
  await modal.getByRole('button', { name: 'Confirmer' }).click()

  await expect(
    page.getByText('Recette ajoutée au planning', { exact: true })
  ).toBeVisible()
  await expect(modal).toBeHidden()

  // Le repas apparaît dans le planning
  await page.goto('/planning')
  await expect(page.getByText(name)).toBeVisible()

  // Liste de courses à partir du jour planifié
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  const todayCell = page.locator('div.cursor-pointer').filter({ hasText: name })
  await todayCell.getByRole('checkbox').click()
  await page.getByRole('button', { name: 'Terminer (1)' }).click()

  await expect(page).toHaveURL(/\/shopping-list$/)
  // The newest list carries the « Dernière » badge
  await page
    .getByRole('main')
    .getByRole('link')
    .filter({ hasText: 'Dernière' })
    .click()

  await expect(page).toHaveURL(/\/shopping-list\/\d+$/)
  await expect(page.getByText('Pâtes', { exact: true })).toBeVisible()
  await expect(page.getByText('Tomate', { exact: true })).toBeVisible()
})
