import { expect, test } from '@playwright/test'
import { loginAs } from './support/auth'
import {
  createRecipeWithIngredients,
  createSharedHousehold,
  createTestUser,
  isoDate,
  userClient,
} from './support/supabase'

test.use({ storageState: { cookies: [], origins: [] } })

test('une recette du foyer est partagée entre ses membres', async ({
  page,
}) => {
  const author = await createTestUser('foyer-auteur')
  const member = await createTestUser('foyer-membre')
  const outsider = await createTestUser('foyer-externe')
  const householdId = await createSharedHousehold([author.id, member.id])

  const name = `Recette du foyer ${Date.now()}`
  const recipe = await createRecipeWithIngredients(author.id, name, householdId)

  // RLS : visible pour les membres, pas pour les autres
  for (const [user, expected] of [
    [member, 1],
    [outsider, 0],
  ] as const) {
    const client = await userClient(user)
    const { data } = await client
      .from('recipes')
      .select('id')
      .eq('id', recipe.id)
    expect(data).toHaveLength(expected)
  }

  // Le membre la voit dans l'app, mais seul l'auteur peut la supprimer
  await loginAs(page, member)
  await page.goto(`/recipes/${recipe.id}`)
  await expect(page.getByText(name, { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Modifier' })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Supprimer la recette' })
  ).toHaveCount(0)

  await loginAs(page, author)
  await page.goto(`/recipes/${recipe.id}`)
  await expect(
    page.getByRole('button', { name: 'Supprimer la recette' })
  ).toBeVisible()
})

test('le planning du foyer est commun aux membres', async ({ page }) => {
  const author = await createTestUser('planning-foyer-a')
  const member = await createTestUser('planning-foyer-b')
  const householdId = await createSharedHousehold([author.id, member.id])
  const name = `Plat du foyer ${Date.now()}`
  const recipe = await createRecipeWithIngredients(author.id, name, householdId)

  // L'auteur planifie, via l'API de l'app
  await loginAs(page, author)
  const response = await page.request.post('/api/planning', {
    data: {
      date: isoDate(),
      type: 1,
      recipeId: recipe.id,
    },
  })
  expect(response.ok()).toBe(true)

  // Le membre le voit directement, sans rien choisir
  await loginAs(page, member)
  await page.goto('/planning')
  await expect(page.getByText(name)).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Perso' })).toHaveCount(0)

  // Un seul repas par créneau pour tout le foyer
  const second = await page.request.post('/api/planning', {
    data: {
      date: isoDate(),
      type: 1,
      recipeId: recipe.id,
    },
  })
  expect(second.ok()).toBe(false)
})
