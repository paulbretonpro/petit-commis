import { expect, test } from '@playwright/test'
import { loginAs } from './support/auth'
import {
  adminClient,
  createRecipeWithIngredients,
  createSharedHousehold,
  createTestUser,
  getHouseholdId,
  isoDate,
  planMeal,
  userClient,
} from './support/supabase'

// Users of their own: these tests change households
test.use({ storageState: { cookies: [], origins: [] } })

test("un code d'invitation fait rejoindre le foyer avec ses recettes", async ({
  page,
}) => {
  const owner = await createTestUser('invite-hote')
  const joiner = await createTestUser('invite-invite')
  const ownerHousehold = await getHouseholdId(owner.id)
  const joinerHousehold = await getHouseholdId(joiner.id)

  const name = `Recette apportée ${Date.now()}`
  const recipe = await createRecipeWithIngredients(joiner.id, name)

  // Same slot planned on both sides: the household keeps its own
  const slot = { date: isoDate(3), type: 0 as const }
  await planMeal({
    ...slot,
    userId: owner.id,
    householdId: ownerHousehold,
    note: 'Repas du foyer',
  })
  await planMeal({
    ...slot,
    userId: joiner.id,
    householdId: joinerHousehold,
    note: 'Repas en double',
  })
  await planMeal({
    date: isoDate(4),
    type: 1,
    userId: joiner.id,
    householdId: joinerHousehold,
    note: 'Repas apporté',
  })

  await loginAs(page, owner)
  const created = await page.request.post('/api/households/invites')
  expect(created.ok()).toBe(true)
  const { code } = await created.json()
  expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/)

  // The code only shows to the members of the household
  const outsider = await userClient(joiner)
  const { data: visible } = await outsider
    .from('household_invites')
    .select('code')
  expect(visible).toHaveLength(0)

  // Typed by hand, in lower case with a dash
  await loginAs(page, joiner)
  const typed = `${code.slice(0, 3)}-${code.slice(3)}`.toLowerCase()
  const preview = await page.request.get(`/api/households/invites/${typed}`)
  expect(preview.ok()).toBe(true)
  expect(await preview.json()).toMatchObject({ status: 'ok', memberCount: 1 })

  const joined = await page.request.post('/api/households/join', {
    data: { code: typed },
  })
  expect(joined.ok()).toBe(true)

  expect(await getHouseholdId(joiner.id)).toBe(ownerHousehold)

  const household = await page.request.get('/api/households')
  expect(await household.json()).toMatchObject({
    id: ownerHousehold,
    memberCount: 2,
  })

  const admin = adminClient()
  const { data: movedRecipe } = await admin
    .from('recipes')
    .select('household_id')
    .eq('id', recipe.id)
    .single()
  expect(movedRecipe?.household_id).toBe(ownerHousehold)

  const { data: planning } = await admin
    .from('planning')
    .select('note')
    .eq('household_id', ownerHousehold)
    .order('date')
  expect(planning?.map((meal) => meal.note)).toEqual([
    'Repas du foyer',
    'Repas apporté',
  ])

  // The emptied household is gone
  const { data: oldHousehold } = await admin
    .from('households')
    .select('id')
    .eq('id', joinerHousehold)
  expect(oldHousehold).toHaveLength(0)
})

test('un code expiré est refusé et les essais sont limités', async ({
  page,
}) => {
  const owner = await createTestUser('invite-expire-hote')
  const guesser = await createTestUser('invite-expire-essai')

  await loginAs(page, owner)
  const { code } = await (
    await page.request.post('/api/households/invites')
  ).json()

  // A new code replaces the previous one
  const { code: freshCode } = await (
    await page.request.post('/api/households/invites')
  ).json()
  expect(freshCode).not.toBe(code)

  const { error } = await adminClient()
    .from('household_invites')
    .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
    .eq('code', freshCode)
  expect(error).toBeNull()

  await loginAs(page, guesser)
  for (const expired of [code, freshCode]) {
    const response = await page.request.get(
      `/api/households/invites/${expired}`
    )
    expect(response.status()).toBe(404)
  }

  // 10 wrong codes in an hour, then even a valid code is refused
  for (let i = 0; i < 8; i++) {
    const response = await page.request.post('/api/households/join', {
      data: { code: 'ZZZZZZ' },
    })
    expect(response.status()).toBe(404)
  }

  await loginAs(page, owner)
  const { code: validCode } = await (
    await page.request.post('/api/households/invites')
  ).json()

  await loginAs(page, guesser)
  const blocked = await page.request.post('/api/households/join', {
    data: { code: validCode },
  })
  expect(blocked.status()).toBe(429)
})

test('il faut quitter son foyer avant d’en rejoindre un autre', async ({
  page,
}) => {
  const member = await createTestUser('invite-membre')
  const partner = await createTestUser('invite-partenaire')
  const other = await createTestUser('invite-autre')
  const household = await createSharedHousehold([member.id, partner.id])

  // Nobody writes memberships directly, even into their own household
  const client = await userClient(member)
  const { error } = await client
    .from('household_members')
    .insert({ household_id: household, user_id: other.id })
  expect(error).not.toBeNull()

  await loginAs(page, other)
  const { code } = await (
    await page.request.post('/api/households/invites')
  ).json()

  await loginAs(page, member)
  const preview = await page.request.get(`/api/households/invites/${code}`)
  expect(await preview.json()).toMatchObject({ status: 'not_alone' })

  const joined = await page.request.post('/api/households/join', {
    data: { code },
  })
  expect(joined.status()).toBe(409)
  expect(await getHouseholdId(member.id)).toBe(household)
})
