import { expect, type Page } from '@playwright/test'

/** Signs in through the login form */
export const loginAs = async (
  page: Page,
  credentials: { email: string; password: string }
) => {
  await page.context().clearCookies()
  await page.goto('/login')
  await page.getByLabel('Email').fill(credentials.email)
  await page
    .getByLabel('Mot de passe', { exact: true })
    .fill(credentials.password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/home$/)
}
