import { expect, test } from '@playwright/test'
import { loginAs } from './support/auth'
import { createTestUser, E2E_EMAIL_PREFIX, E2E_USER } from './support/supabase'

test.describe('connexion', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('une page protégée renvoie vers la connexion', async ({ page }) => {
    await page.goto('/planning')
    await expect(page).toHaveURL(/\/login/)
  })

  test('un mauvais mot de passe affiche une erreur', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill(E2E_USER.email)
    await page
      .getByLabel('Mot de passe', { exact: true })
      .fill('mauvais-mot-de-passe')
    await page.getByRole('button', { name: 'Se connecter' }).click()

    await expect(
      page.getByText('Votre email ou votre mot de passe est incorrect', {
        exact: true,
      })
    ).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test('Google désactivé sur Supabase affiche un message', async ({ page }) => {
    // The local Supabase has no Google provider
    await page.goto('/login')
    await page.getByRole('button', { name: 'Continuer avec Google' }).click()

    await expect(
      page.getByText("La connexion avec Google n'est pas encore activée.", {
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

  test('créer un compte depuis la page de connexion', async ({ page }) => {
    const email = `${E2E_EMAIL_PREFIX}signup-${Date.now()}@petit-commis.test`

    await page.goto('/login')
    await page.getByRole('link', { name: 'Créer un compte' }).click()
    await expect(page).toHaveURL(/\/signup$/)

    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Mot de passe', { exact: true }).fill('court')
    await page.getByRole('button', { name: 'Créer mon compte' }).click()
    await expect(page.getByText('8 caractères minimum.')).toBeVisible()
    await expect(page).toHaveURL(/\/signup$/)

    // Email confirmation is off on the local Supabase: signed in right away
    await page
      .getByLabel('Mot de passe', { exact: true })
      .fill('e2e-password-789')
    await page.getByRole('button', { name: 'Créer mon compte' }).click()
    await expect(page).toHaveURL(/\/home$/)
  })

  test('un email déjà utilisé ne crée pas de second compte', async ({
    page,
  }) => {
    await page.goto('/signup')
    await page.getByLabel('Email').fill(E2E_USER.email)
    await page
      .getByLabel('Mot de passe', { exact: true })
      .fill('e2e-password-789')
    await page.getByRole('button', { name: 'Créer mon compte' }).click()

    await expect(
      page.getByText('Un compte existe déjà avec cet email. Connectez-vous.', {
        exact: true,
      })
    ).toBeVisible()
    await expect(page).toHaveURL(/\/signup$/)
  })
})

test('le retour de Google via /confirm affiche l’accueil', async ({ page }) => {
  // Signed in: /confirm is where Supabase sends the user back after Google
  await page.goto('/confirm')

  await expect(page).toHaveURL(/\/home$/)
  await expect(
    page.getByRole('heading', { name: /qu'est-ce qu'on mange/ })
  ).toBeVisible()
})

test('recharger l’accueil garde la session', async ({ page }) => {
  // /home is rendered on the client only: the session comes from the cookies
  await page.goto('/home')
  await page.reload()

  await expect(page).toHaveURL(/\/home$/)
  await expect(
    page.getByRole('heading', { name: /qu'est-ce qu'on mange/ })
  ).toBeVisible()
})
