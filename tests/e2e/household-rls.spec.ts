import { expect, test } from '@playwright/test'
import {
  createRecipeWithIngredients,
  E2E_OTHER_USER,
  E2E_USER,
  getUserId,
  userClient,
} from './support/supabase'

// Strict RLS: an account never sees the data of a household it is not in
test('une recette personnelle reste invisible pour un autre compte', async ({
  page,
}) => {
  const name = `Recette privée E2E ${Date.now()}`
  const userId = await getUserId(E2E_USER.email)
  const recipe = await createRecipeWithIngredients(userId, name)

  const owner = await userClient(E2E_USER)
  const { data: ownRows } = await owner
    .from('recipes')
    .select('id')
    .eq('id', recipe.id)
  expect(ownRows).toHaveLength(1)

  const other = await userClient(E2E_OTHER_USER)
  const { data: otherRows } = await other
    .from('recipes')
    .select('id')
    .eq('id', recipe.id)
  expect(otherRows).toHaveLength(0)

  const { error } = await other.from('planning').insert({
    date: '2030-01-01',
    type: 0,
    recipe_id: recipe.id,
    user_id: await getUserId(E2E_OTHER_USER.email),
    household_id: recipe.householdId,
  })
  expect(error).not.toBeNull()

  // Côté app : la fiche n'affiche pas la recette de l'autre compte
  await page.context().clearCookies()
  await page.goto('/login')
  await page.getByLabel('Email').fill(E2E_OTHER_USER.email)
  await page.getByLabel('Password').fill(E2E_OTHER_USER.password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/home$/)

  const apiResponse = page.waitForResponse((response) =>
    response.url().includes(`/api/recipes/${recipe.id}`)
  )
  await page.goto(`/recipes/${recipe.id}`)
  expect((await apiResponse).ok()).toBe(false)
  await expect(page.getByText(name)).toHaveCount(0)
  await expect(page).not.toHaveURL(/\/login/)
})
