import { expect, test as setup } from '@playwright/test'
import { E2E_USER } from './support/supabase'

const authFile = 'tests/e2e/.auth/user.json'

setup('se connecter', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill(E2E_USER.email)
  await page.getByLabel('Mot de passe', { exact: true }).fill(E2E_USER.password)
  await page.getByRole('button', { name: 'Se connecter' }).click()

  await expect(page).toHaveURL(/\/home$/)

  await page.context().storageState({ path: authFile })
})
