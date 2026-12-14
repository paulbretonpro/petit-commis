import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../../database.types'

export const E2E_USER = {
  email: 'e2e-user@petit-commis.test',
  password: 'e2e-password-123',
}

export const E2E_OTHER_USER = {
  email: 'e2e-other@petit-commis.test',
  password: 'e2e-password-456',
}

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '0.0.0.0'])

const required = (name: string) => {
  const value = process.env[name]
  if (!value) {
    throw new Error(
      `${name} is missing. Start the local Supabase (npx supabase start) and export its keys, see tests/e2e/README.md.`
    )
  }
  return value
}

/**
 * URL of the Supabase used by the tests. Refuses anything but a local
 * instance: the tests create and delete data.
 */
export const supabaseUrl = () => {
  const url = required('SUPABASE_URL')
  if (!LOCAL_HOSTS.has(new URL(url).hostname)) {
    throw new Error(
      `E2E tests only run against a local Supabase, got ${url}. Never point them at production.`
    )
  }
  return url
}

/** Service role client: bypasses RLS, for setup and assertions only */
export const adminClient = (): SupabaseClient<Database> =>
  createClient<Database>(supabaseUrl(), required('SUPABASE_SERVICE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })

/** Client signed in as a user: RLS applies */
export const userClient = async (credentials: {
  email: string
  password: string
}): Promise<SupabaseClient<Database>> => {
  const client = createClient<Database>(
    supabaseUrl(),
    required('SUPABASE_KEY'),
    {
      auth: { persistSession: false, autoRefreshToken: false },
    }
  )
  const { error } = await client.auth.signInWithPassword(credentials)
  if (error) throw error
  return client
}

export const getUserId = async (email: string) => {
  const { data, error } = await adminClient().auth.admin.listUsers()
  if (error) throw error
  const user = data.users.find((u) => u.email === email)
  if (!user) throw new Error(`User ${email} not found`)
  return user.id
}

/** The household of a user: every user belongs to exactly one */
export const getHouseholdId = async (userId: string) => {
  const { data, error } = await adminClient()
    .from('household_members')
    .select('household_id')
    .eq('user_id', userId)
    .single()
  if (error) throw error
  return data.household_id
}

/** Today in YYYY-MM-DD, in the timezone the browser uses */
export const todayIso = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(
    new Date()
  )

/**
 * A recipe with ingredients in the user's household, created
 * directly in the database (the form has no ingredient picker).
 */
export const createRecipeWithIngredients = async (
  userId: string,
  name: string,
  /** Household of the recipe, the user's own by default */
  household?: string
) => {
  const admin = adminClient()
  const householdId = household ?? (await getHouseholdId(userId))

  const { data: recipe, error } = await admin
    .from('recipes')
    .insert({
      name,
      nb_persons: 2,
      category_id: 4,
      owner_id: userId,
      household_id: householdId,
    })
    .select('id')
    .single()
  if (error) throw error

  const { data: ingredients, error: ingredientsError } = await admin
    .from('ingredients')
    .select('id, name')
    .in('name', ['Pâtes', 'Tomate'])
  if (ingredientsError) throw ingredientsError

  const { error: linkError } = await admin.from('ingredients_recipes').insert(
    ingredients.map((ingredient) => ({
      recipe_id: recipe.id,
      ingredient_id: ingredient.id,
      quantity: ingredient.name === 'Pâtes' ? '500' : '3',
      unit: ingredient.name === 'Pâtes' ? ('g' as const) : null,
    }))
  )
  if (linkError) throw linkError

  return { id: recipe.id, householdId }
}

/** Every test user email starts with this, so the global setup can wipe them */
export const E2E_EMAIL_PREFIX = 'e2e-'

/**
 * A fresh confirmed user, for tests that need data of their own (planning
 * days, households) without clashing with other tests.
 */
export const createTestUser = async (label: string) => {
  const credentials = {
    email: `${E2E_EMAIL_PREFIX}${label}-${Date.now()}@petit-commis.test`,
    password: 'e2e-password-789',
  }
  const { data, error } = await adminClient().auth.admin.createUser({
    ...credentials,
    email_confirm: true,
  })
  if (error) throw error
  return { ...credentials, id: data.user.id }
}

/** Date in YYYY-MM-DD, `offset` days from today (Europe/Paris) */
export const isoDate = (offset = 0) => {
  const date = new Date(`${todayIso()}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

/** A planned meal (recipe and/or note), written directly in the database */
export const planMeal = async (meal: {
  userId: string
  householdId: string
  date: string
  type: 0 | 1
  recipeId?: number
  note?: string
}) => {
  const { data, error } = await adminClient()
    .from('planning')
    .insert({
      user_id: meal.userId,
      household_id: meal.householdId,
      date: meal.date,
      type: meal.type,
      recipe_id: meal.recipeId ?? null,
      note: meal.note ?? null,
    })
    .select('id')
    .single()
  if (error) throw error
  return data.id
}

/**
 * A household ("foyer") of several members: the others join the household
 * of the first one, and their own (empty) household is deleted.
 */
export const createSharedHousehold = async (memberIds: string[]) => {
  const admin = adminClient()
  const [firstId, ...othersIds] = memberIds
  if (!firstId) throw new Error('A household needs at least one member')

  const householdId = await getHouseholdId(firstId)

  for (const userId of othersIds) {
    const previousId = await getHouseholdId(userId)

    const { error: leaveError } = await admin
      .from('household_members')
      .delete()
      .eq('user_id', userId)
    if (leaveError) throw leaveError

    const { error: deleteError } = await admin
      .from('households')
      .delete()
      .eq('id', previousId)
    if (deleteError) throw deleteError

    const { error: joinError } = await admin
      .from('household_members')
      .insert({ household_id: householdId, user_id: userId, role: 'member' })
    if (joinError) throw joinError
  }

  return householdId
}
