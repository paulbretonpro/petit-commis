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

  // 500 g de pâtes et 3 tomates: name first, then the quantity
  await expect(
    page.getByRole('checkbox', { name: /Pâtes\s*500\s*g/ })
  ).toBeVisible()

  // The meals the list was built from, above the list
  const meals = page.getByRole('region', { name: 'Repas de cette liste' })
  await expect(meals.getByRole('link', { name: recipeName })).toHaveAttribute(
    'href',
    `/recipes/${recipe.id}`
  )

  // A ticked line moves to the « Dans le panier » card, still ticked
  const tomato = page.getByRole('checkbox', { name: /Tomate/ })
  await tomato.check()
  await expect(tomato).toBeChecked()
  await expect(
    page.getByRole('heading', { name: 'Dans le panier' })
  ).toBeVisible()

  await page.getByRole('button', { name: /Actions pour « Pâtes »/ }).click()
  await page.getByRole('menuitem', { name: 'Supprimer' }).click()

  await expect(page.getByText('Pâtes', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Tomate', { exact: true })).toBeVisible()
})

test('ajouter des lignes à cocher dans la liste de courses', async ({
  page,
}) => {
  const user = await createTestUser('courses-lignes')
  const householdId = await getHouseholdId(user.id)
  const recipe = await createRecipeWithIngredients(
    user.id,
    `Lignes ${Date.now()}`
  )
  const date = isoDate(3)
  await planMeal({
    userId: user.id,
    householdId,
    date,
    type: 0,
    recipeId: recipe.id,
  })

  const client = await userClient(user)
  const { data: listId, error } = await client.rpc(
    'generate_and_insert_shopping_list',
    { p_household_id: householdId, p_dates: [date] }
  )
  expect(error).toBeNull()

  await loginAs(page, user)
  await page.goto(`/shopping-list/${listId}`)
  await expect(page.getByRole('checkbox', { name: /Pâtes/ })).toBeVisible()

  // Two lines typed in a row: the field stays open after each one
  await page.getByRole('button', { name: 'Ajouter une ligne' }).click()
  const input = page.getByRole('textbox', {
    name: 'Nouvelle ligne de la liste',
  })
  await input.fill('Papier toilette')
  await input.press('Enter')
  await expect(
    page.getByRole('checkbox', { name: 'Papier toilette' })
  ).toBeVisible()
  await input.fill('6 œufs')
  await input.press('Enter')

  const eggs = page.getByRole('checkbox', { name: '6 œufs' })
  await expect(eggs).toBeVisible()
  await eggs.check()
  await expect(eggs).toBeChecked()

  // Shown at once, saved in the background: wait for both saves
  await expect(
    page.getByRole('button', { name: /Enregistrement de/ })
  ).toHaveCount(0)

  // Saved: still there after a reload, after the recipe's ingredients
  await page.reload()
  const labels = page.getByRole('checkbox')
  await expect(labels.last()).toHaveAccessibleName('6 œufs')
  await expect(
    page.getByRole('checkbox', { name: 'Papier toilette' })
  ).toBeVisible()
})

test("réessayer l'ajout d'une ligne qui n'a pas pu être enregistrée", async ({
  page,
}) => {
  const user = await createTestUser('courses-reessai')
  const householdId = await getHouseholdId(user.id)
  const recipe = await createRecipeWithIngredients(
    user.id,
    `Reessai ${Date.now()}`
  )
  const date = isoDate(4)
  await planMeal({
    userId: user.id,
    householdId,
    date,
    type: 0,
    recipeId: recipe.id,
  })

  const client = await userClient(user)
  const { data: listId, error } = await client.rpc(
    'generate_and_insert_shopping_list',
    { p_household_id: householdId, p_dates: [date] }
  )
  expect(error).toBeNull()

  await loginAs(page, user)
  await page.goto(`/shopping-list/${listId}`)
  await expect(page.getByRole('checkbox', { name: /Pâtes/ })).toBeVisible()

  // The first save fails (network down)
  const itemUrl = `**/api/shopping-list/${listId}/item`
  await page.route(itemUrl, (route) => route.abort())

  await page.getByRole('button', { name: 'Ajouter une ligne' }).click()
  const input = page.getByRole('textbox', {
    name: 'Nouvelle ligne de la liste',
  })
  await input.fill('Lessive')
  await input.press('Enter')

  // The line is there right away, then flagged with a retry button
  await expect(page.getByRole('checkbox', { name: /Lessive/ })).toBeVisible()
  await expect(page.getByText('Non enregistrée')).toBeVisible()

  await page.unroute(itemUrl)
  await page
    .getByRole('button', { name: "Réessayer d'ajouter « Lessive »" })
    .click()
  await expect(page.getByText('Non enregistrée')).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: /Enregistrement de/ })
  ).toHaveCount(0)

  await page.reload()
  await expect(
    page.getByRole('checkbox', { name: 'Lessive', exact: true })
  ).toBeVisible()
})

test('créer une liste vide puis y ajouter une recette', async ({ page }) => {
  const user = await createTestUser('courses-recettes')
  const recipeName = `Liste vide ${Date.now()}`
  const recipe = await createRecipeWithIngredients(user.id, recipeName)

  await loginAs(page, user)
  await page.goto('/shopping-list')
  await page.getByRole('button', { name: 'Créer une liste' }).click()

  await expect(page).toHaveURL(/\/shopping-list\/\d+$/)
  await expect(page.getByText('Cette liste est vide')).toBeVisible()

  await page
    .getByRole('button', { name: 'Ajouter des recettes' })
    .first()
    .click()
  const dialog = page.getByRole('dialog', { name: 'Ajouter des recettes' })
  await dialog.getByText(recipeName, { exact: true }).click()
  await dialog.getByRole('button', { name: 'Ajouter 1 recette' }).click()
  await expect(dialog).toBeHidden()

  // The recipe's ingredients are in the list, the recipe in the meals card
  await expect(
    page.getByRole('checkbox', { name: /Pâtes\s*500\s*g/ })
  ).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /Tomate/ })).toBeVisible()
  const meals = page.getByRole('region', { name: 'Repas de cette liste' })
  await expect(meals.getByRole('link', { name: recipeName })).toHaveAttribute(
    'href',
    `/recipes/${recipe.id}`
  )

  // Adding it again (from the ⋮ menu) sums the quantities instead of
  // doubling the lines
  await page.getByRole('button', { name: 'Actions de la liste' }).click()
  await page.getByRole('menuitem', { name: 'Ajouter des recettes' }).click()
  await dialog.getByText(recipeName, { exact: true }).click()
  await dialog.getByRole('button', { name: 'Ajouter 1 recette' }).click()
  await expect(dialog).toBeHidden()
  // (checked on the shown quantity: the checkbox keeps its first name)
  await expect(page.getByText('1kg', { exact: true })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /Pâtes/ })).toHaveCount(1)
})

test('les recettes du planning sont proposées en premier', async ({ page }) => {
  const user = await createTestUser('courses-planning')
  const householdId = await getHouseholdId(user.id)
  const stamp = Date.now()
  // Created last, so the recipes page would list it first
  const planned = await createRecipeWithIngredients(user.id, `Prévue ${stamp}`)
  await createRecipeWithIngredients(user.id, `Pas prévue ${stamp}`)
  await planMeal({
    userId: user.id,
    householdId,
    date: isoDate(1),
    type: 1,
    recipeId: planned.id,
  })

  await loginAs(page, user)
  await page.goto('/shopping-list')
  await page.getByRole('button', { name: 'Créer une liste' }).click()
  await page
    .getByRole('button', { name: 'Ajouter des recettes' })
    .first()
    .click()

  const dialog = page.getByRole('dialog', { name: 'Ajouter des recettes' })
  const plannedSection = dialog.getByRole('region', { name: 'Au planning' })
  await expect(plannedSection.getByText(`Prévue ${stamp}`)).toBeVisible()
  await expect(plannedSection.getByText('Demain · Soir')).toBeVisible()
  const others = dialog.getByRole('region', { name: 'Autres recettes' })
  await expect(others.getByText(`Pas prévue ${stamp}`)).toBeVisible()
  // Listed once, in the planned section only
  await expect(
    dialog.getByText(`Prévue ${stamp}`, { exact: true })
  ).toHaveCount(1)
})

test('supprimer une liste de courses depuis son menu', async ({ page }) => {
  const user = await createTestUser('courses-suppression')

  await loginAs(page, user)
  await page.goto('/shopping-list')
  await page.getByRole('button', { name: 'Créer une liste' }).click()
  await expect(page).toHaveURL(/\/shopping-list\/\d+$/)

  await page.getByRole('button', { name: 'Actions de la liste' }).click()
  await page.getByRole('menuitem', { name: 'Supprimer cette liste' }).click()
  const dialog = page.getByRole('dialog', { name: 'Supprimer cette liste ?' })
  await dialog.getByRole('button', { name: 'Supprimer' }).click()

  await expect(page).toHaveURL(/\/shopping-list$/)
  await expect(page.getByText('Aucune liste de courses')).toBeVisible()
})

test('les coches sont enregistrées et partagées en direct', async ({
  page,
  browser,
}) => {
  const user = await createTestUser('courses-direct')
  const householdId = await getHouseholdId(user.id)
  const recipe = await createRecipeWithIngredients(
    user.id,
    `Direct ${Date.now()}`
  )
  const date = isoDate(6)
  await planMeal({
    userId: user.id,
    householdId,
    date,
    type: 0,
    recipeId: recipe.id,
  })

  const client = await userClient(user)
  const { data: listId, error } = await client.rpc(
    'generate_and_insert_shopping_list',
    { p_household_id: householdId, p_dates: [date] }
  )
  expect(error).toBeNull()

  // Two screens on the same list, like two members of the household
  await loginAs(page, user)
  await page.goto(`/shopping-list/${listId}`)
  const other = await (
    await browser.newContext({ storageState: { cookies: [], origins: [] } })
  ).newPage()
  await loginAs(other, user)
  await other.goto(`/shopping-list/${listId}`)
  await expect(other.getByRole('checkbox', { name: /Tomate/ })).toBeVisible()

  // Ticked on one screen: in the cart on the other, without a reload
  await page.getByRole('checkbox', { name: /Tomate/ }).check()
  await expect(other.getByRole('checkbox', { name: /Tomate/ })).toBeChecked()
  await expect(
    other.getByRole('heading', { name: 'Dans le panier' })
  ).toBeVisible()

  // A line added on one screen shows up on the other
  await page.getByRole('button', { name: 'Ajouter une ligne' }).click()
  const input = page.getByRole('textbox', {
    name: 'Nouvelle ligne de la liste',
  })
  await input.fill('Lessive')
  await input.press('Enter')
  await expect(
    other.getByRole('checkbox', { name: 'Lessive', exact: true })
  ).toBeVisible()

  // Saved: still ticked after a reload
  await page.reload()
  await expect(page.getByRole('checkbox', { name: /Tomate/ })).toBeChecked()

  // « Tout décocher » on the other screen empties the cart here too
  await other.getByRole('button', { name: 'Tout décocher' }).click()
  await expect(page.getByRole('checkbox', { name: /Tomate/ })).not.toBeChecked()
  await expect(
    page.getByRole('heading', { name: 'Dans le panier' })
  ).toHaveCount(0)

  await other.context().close()
})

test('terminer une liste quand tout est coché, puis la rouvrir', async ({
  page,
}) => {
  const user = await createTestUser('courses-terminer')
  const householdId = await getHouseholdId(user.id)
  const recipe = await createRecipeWithIngredients(
    user.id,
    `Terminer ${Date.now()}`
  )
  const date = isoDate(7)
  await planMeal({
    userId: user.id,
    householdId,
    date,
    type: 0,
    recipeId: recipe.id,
  })

  const client = await userClient(user)
  const { data: listId, error } = await client.rpc(
    'generate_and_insert_shopping_list',
    { p_household_id: householdId, p_dates: [date] }
  )
  expect(error).toBeNull()

  await loginAs(page, user)
  await page.goto(`/shopping-list/${listId}`)

  // Not before everything is in the cart
  const finish = page.getByRole('button', { name: 'Terminer la liste' })
  await page.getByRole('checkbox', { name: /Pâtes/ }).check()
  await expect(finish).toHaveCount(0)
  await page.getByRole('checkbox', { name: /Tomate/ }).check()

  await finish.click()

  // Back on the lists, under « Terminées »
  await expect(page).toHaveURL(/\/shopping-list$/)
  const done = page.getByRole('region', { name: 'Terminées' })
  await expect(done.getByText(/terminée le/)).toBeVisible()

  await done.getByRole('link').first().click()
  await expect(page.getByText(/^\s*Terminée le/)).toBeVisible()
  await expect(finish).toHaveCount(0)

  await page.getByRole('button', { name: 'Actions de la liste' }).click()
  await page.getByRole('menuitem', { name: 'Rouvrir la liste' }).click()
  await expect(page.getByText(/^\s*Créée le/)).toBeVisible()
  await expect(finish).toBeVisible()
})
