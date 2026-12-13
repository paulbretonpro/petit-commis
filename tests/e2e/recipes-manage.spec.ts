import { devices, expect, test } from '@playwright/test'
import {
  adminClient,
  createRecipeWithIngredients,
  E2E_USER,
  getUserId,
  isoDate,
  planMeal,
} from './support/supabase'

test('rechercher une recette par son nom', async ({ page }) => {
  const token = `Cherche${Date.now()}`
  const userId = await getUserId(E2E_USER.email)
  await createRecipeWithIngredients(userId, `Gratin ${token}`)
  await createRecipeWithIngredients(userId, `Autre recette ${Date.now()}`)

  await page.goto('/recipes')
  await page.getByPlaceholder('Ex : Sushis').fill(token)

  await expect(page.getByText(`Gratin ${token}`)).toBeVisible()
  await expect(page.getByText(/^Autre recette/)).toHaveCount(0)
})

test.describe('sur mobile', () => {
  // The app picks its mobile layout from the user agent. A device's browser
  // type cannot change inside a describe group, so it is left out.
  const { defaultBrowserType: _, ...pixel } = devices['Pixel 7']
  test.use(pixel)

  test('rechercher une recette depuis la barre de recherche', async ({
    page,
  }) => {
    const token = `Mobile${Date.now()}`
    const userId = await getUserId(E2E_USER.email)
    await createRecipeWithIngredients(userId, `Tarte ${token}`)
    await createRecipeWithIngredients(userId, `Autre recette ${Date.now()}`)

    await page.goto('/recipes')
    const search = page.getByPlaceholder('Rechercher une recette')
    await expect(page.getByText(/^Autre recette/).first()).toBeVisible()

    await search.fill(token)

    await expect(page.getByText(`Tarte ${token}`)).toBeVisible()
    await expect(page.getByText(/^Autre recette/)).toHaveCount(0)

    // Clearing the search shows every recipe again
    await page.getByRole('button', { name: 'Clear input' }).first().click()
    await expect(page.getByText(/^Autre recette/).first()).toBeVisible()
  })
})

test('modifier une recette', async ({ page }) => {
  const userId = await getUserId(E2E_USER.email)
  const recipe = await createRecipeWithIngredients(
    userId,
    `Avant modif ${Date.now()}`
  )
  const newName = `Après modif ${Date.now()}`

  await page.goto(`/recipes/${recipe.id}/edit`)
  const nameInput = page.getByPlaceholder('Ex. Lasagnes de grand-mère')
  await expect(nameInput).toHaveValue(/^Avant modif/)
  await nameInput.fill(newName)
  await page.getByRole('button', { name: 'Enregistrer' }).click()

  await expect(page).toHaveURL(new RegExp(`/recipes/${recipe.id}$`))
  await expect(page.getByText(newName, { exact: true })).toBeVisible()
})

test('supprimer une recette prévue au planning', async ({ page }) => {
  const name = `À supprimer ${Date.now()}`
  const userId = await getUserId(E2E_USER.email)
  const recipe = await createRecipeWithIngredients(userId, name)
  await planMeal({
    userId,
    householdId: recipe.householdId,
    date: isoDate(30),
    type: 1,
    recipeId: recipe.id,
  })

  await page.goto(`/recipes/${recipe.id}`)
  await page.getByRole('button', { name: 'Supprimer la recette' }).click()

  const modal = page.getByRole('dialog', { name: 'Supprimer la recette ?' })
  await expect(modal.getByText('Prévue pour 1 repas à venir')).toBeVisible()
  await modal.getByRole('button', { name: 'Supprimer', exact: true }).click()

  await expect(page).toHaveURL(/\/recipes$/)
  await expect(
    page.getByText(`« ${name} » a été supprimée`, { exact: true })
  ).toBeVisible()

  const admin = adminClient()
  const { data: recipes } = await admin
    .from('recipes')
    .select('id')
    .eq('id', recipe.id)
  expect(recipes).toHaveLength(0)
  const { data: meals } = await admin
    .from('planning')
    .select('id')
    .eq('recipe_id', recipe.id)
  expect(meals).toHaveLength(0)
})
