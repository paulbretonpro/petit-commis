import { expect, test } from '@playwright/test'

test('créer une recette', async ({ page }) => {
  const name = `Lasagnes E2E ${Date.now()}`

  await page.goto('/recipes/create')
  await page.getByPlaceholder('Ex. Lasagnes de grand-mère').fill(name)

  await page.getByText('Choisir', { exact: true }).click()
  await page.getByRole('option', { name: 'plat', exact: true }).click()

  await page.getByRole('button', { name: 'Créer la recette' }).click()

  await expect(page).toHaveURL(/\/recipes\/\d+$/)
  await expect(page.getByText(name, { exact: true })).toBeVisible()
  await expect(page.getByText('plat', { exact: true })).toBeVisible()
})

test('un formulaire incomplet est refusé', async ({ page }) => {
  await page.goto('/recipes/create')
  await page.getByRole('button', { name: 'Créer la recette' }).click()

  await expect(
    page.getByText('Formulaire incomplet', { exact: true })
  ).toBeVisible()
  await expect(page).toHaveURL(/\/recipes\/create$/)
})
