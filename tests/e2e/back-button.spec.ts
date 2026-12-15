import { expect, test } from '@playwright/test'

const backButton = (page: import('@playwright/test').Page) =>
  page.getByRole('main').getByRole('button', { name: 'Retour' })

test('le bouton retour mène à l’accueil sur une page ouverte directement', async ({
  page,
}) => {
  await page.goto('/planning')
  await backButton(page).click()

  await expect(page).toHaveURL(/\/home$/)
})

test('le bouton retour revient à la page précédente de l’application', async ({
  page,
}) => {
  await page.goto('/profile')
  // In-app navigation, so the profile page is in the app history
  await page.getByRole('link', { name: 'Planning' }).first().click()
  await expect(page).toHaveURL(/\/planning$/)

  await backButton(page).click()

  await expect(page).toHaveURL(/\/profile$/)
})
