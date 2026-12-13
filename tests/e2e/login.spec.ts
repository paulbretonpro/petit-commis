import { expect, test } from '@playwright/test'
import { loginAs } from './support/auth'
import { createTestUser, E2E_USER } from './support/supabase'

test.describe('connexion', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('une page protégée renvoie vers la connexion', async ({ page }) => {
    await page.goto('/planning')
    await expect(page).toHaveURL(/\/login/)
  })

  test('un mauvais mot de passe affiche une erreur', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill(E2E_USER.email)
    await page.getByLabel('Password').fill('mauvais-mot-de-passe')
    await page.getByRole('button', { name: 'Se connecter' }).click()

    await expect(
      page.getByText('Votre email ou votre mot de passe est incorrect', {
        exact: true,
      })
    ).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test('se déconnecter depuis le profil', async ({ page }) => {
    // A user of its own: signing out revokes the session
    const user = await createTestUser('logout')
    await loginAs(page, user)

    await page.goto('/profile')
    await expect(page.getByText(user.email)).toBeVisible()
    await page.getByRole('button', { name: 'Se déconnecter' }).click()

    await expect(page).toHaveURL(/\/login/)
    await page.goto('/planning')
    await expect(page).toHaveURL(/\/login/)
  })
})
