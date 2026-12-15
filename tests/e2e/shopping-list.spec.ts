import { expect, test } from '@playwright/test'
import { loginAs } from './support/auth'
import {
  createRecipeWithIngredients,
  createTestUser,
  getHouseholdId,
  isoDate,
  planMeal,
  userClient,
} from './support/supabase'

test.use({ storageState: { cookies: [], origins: [] } })

test('cocher et retirer un ingrédient de la liste de courses', async ({
  page,
}) => {
  const user = await createTestUser('courses')
  const householdId = await getHouseholdId(user.id)
  const recipeName = `Courses ${Date.now()}`
  const recipe = await createRecipeWithIngredients(user.id, recipeName)
  const date = isoDate(2)
  await planMeal({
    userId: user.id,
    householdId,
    date,
    type: 0,
    recipeId: recipe.id,
  })

  // Same RPC as the app, run as the user (RLS applies)
  const client = await userClient(user)
  const { data: listId, error } = await client.rpc(
    'generate_and_insert_shopping_list',
    { p_household_id: householdId, p_dates: [date] }
  )
  expect(error).toBeNull()

  await loginAs(page, user)
  await page.goto(`/shopping-list/${listId}`)

  // 500 g de pâtes et 3 tomates
  await expect(
    page.getByRole('checkbox', { name: /500\s*g\s*Pâtes/ })
  ).toBeVisible()

  // The meals the list was built from, above the list
  const meals = page.getByRole('region', { name: 'Repas de cette liste' })
  await expect(meals.getByRole('link', { name: recipeName })).toHaveAttribute(
    'href',
    `/recipes/${recipe.id}`
  )

  const tomato = page.getByRole('checkbox', { name: /Tomate/ })
  await tomato.check()
  await expect(tomato).toBeChecked()

  const pastaRow = page
    .locator('div.p-4.flex.gap-4')
    .filter({ hasText: 'Pâtes' })
  await pastaRow.getByRole('button').last().click()
  await page.getByRole('menuitem', { name: 'Supprimer' }).click()

  await expect(page.getByText('Pâtes', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Tomate', { exact: true })).toBeVisible()
})
