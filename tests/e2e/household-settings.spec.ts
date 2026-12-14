import { expect, test } from '@playwright/test'
import { loginAs } from './support/auth'
import {
  adminClient,
  createRecipeWithIngredients,
  createSharedHousehold,
  createTestUser,
  getHouseholdId,
} from './support/supabase'

// Users of their own: these tests change households
test.use({ storageState: { cookies: [], origins: [] } })

test('créer un foyer puis le rejoindre avec son code', async ({ page }) => {
  const owner = await createTestUser('reglages-hote')
  const joiner = await createTestUser('reglages-invite')

  await loginAs(page, owner)
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Créer un foyer' }).click()

  const createModal = page.getByRole('dialog', { name: 'Créer un foyer' })
  await createModal.getByLabel('Nom du foyer').fill('Foyer E2E')
  await createModal.getByRole('button', { name: 'Continuer' }).click()

  const inviteModal = page.getByRole('dialog', {
    name: 'Inviter dans le foyer',
  })
  const codeLocator = inviteModal.getByTestId('household-invite-code')
  await expect(codeLocator).toHaveText(/^[A-Z2-9]{3}-[A-Z2-9]{3}$/)
  const code = (await codeLocator.textContent())!.trim()

  await loginAs(page, joiner)
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Rejoindre un foyer' }).click()

  // No camera in CI: the code is typed by hand
  const joinModal = page.getByRole('dialog', { name: 'Rejoindre un foyer' })
  await joinModal.getByPlaceholder('K7M-Q2P').fill(code.toLowerCase())
  await joinModal.getByRole('button', { name: 'Valider' }).click()

  const confirm = page.getByRole('dialog', { name: 'Rejoindre ce foyer ?' })
  await expect(confirm.getByText('Foyer E2E')).toBeVisible()
  await confirm.getByRole('button', { name: 'Rejoindre' }).click()

  await expect(page).toHaveURL(/\/home$/)
  expect(await getHouseholdId(joiner.id)).toBe(await getHouseholdId(owner.id))

  await page.goto('/profile')
  await expect(page.getByText('2 membres partagent')).toBeVisible()
  await expect(
    page.getByRole('button', { name: "Inviter quelqu'un" })
  ).toBeVisible()
})

test('le lien du QR code ramène sur la page après la connexion', async ({
  page,
}) => {
  const owner = await createTestUser('lien-hote')
  const joiner = await createTestUser('lien-invite')

  await loginAs(page, owner)
  const { code } = await (
    await page.request.post('/api/households/invites')
  ).json()

  await page.context().clearCookies()
  await page.goto(`/foyer/rejoindre?code=${code}`)
  await expect(page).toHaveURL(/\/login/)

  await page.getByLabel('Email').fill(joiner.email)
  await page.getByLabel('Mot de passe', { exact: true }).fill(joiner.password)
  await page.getByRole('button', { name: 'Se connecter' }).click()

  await expect(page).toHaveURL(/\/foyer\/rejoindre\?code=/)
  await page.getByRole('button', { name: 'Rejoindre' }).click()
  await expect(page).toHaveURL(/\/home$/)
  expect(await getHouseholdId(joiner.id)).toBe(await getHouseholdId(owner.id))
})

test('quitter le foyer laisse ses recettes aux autres membres', async ({
  page,
}) => {
  const member = await createTestUser('quitter-membre')
  const partner = await createTestUser('quitter-partenaire')
  const household = await createSharedHousehold([partner.id, member.id])
  const recipe = await createRecipeWithIngredients(
    member.id,
    `Recette laissée ${Date.now()}`,
    household
  )

  await loginAs(page, member)
  await page.goto('/profile')
  await expect(page.getByText(partner.email)).toBeVisible()
  await page.getByRole('button', { name: 'Quitter le foyer' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Quitter', exact: true })
    .click()
  await expect(page).toHaveURL(/\/home$/)

  expect(await getHouseholdId(member.id)).not.toBe(household)
  expect(await getHouseholdId(partner.id)).toBe(household)

  const { data } = await adminClient()
    .from('recipes')
    .select('household_id')
    .eq('id', recipe.id)
    .single()
  expect(data?.household_id).toBe(household)

  // Alone again: nothing left to leave
  const again = await page.request.post('/api/households/leave')
  expect(again.status()).toBe(409)

  await page.goto('/profile')
  await expect(
    page.getByRole('button', { name: 'Créer un foyer' })
  ).toBeVisible()
})
