import { expect, test } from '@playwright/test'
import {
  createRecipeWithIngredients,
  E2E_USER,
  getUserId,
} from './support/supabase'

test('ajouter une recette au planning depuis sa fiche', async ({ page }) => {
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

  // Shopping lists are no longer built from the planning
  await expect(
    page.getByRole('button', { name: 'Créer', exact: true })
  ).toHaveCount(0)
})
