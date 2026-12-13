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

export const getPersonalHouseholdId = async (userId: string) => {
  const { data, error } = await adminClient()
    .from('households')
    .select('id')
    .eq('kind', 'personal')
    .eq('created_by', userId)
    .single()
  if (error) throw error
  return data.id
}

/** Today in YYYY-MM-DD, in the timezone the browser uses */
export const todayIso = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(
    new Date()
  )

/**
 * A recipe with ingredients in the user's personal household, created
 * directly in the database (the form has no ingredient picker).
 */
export const createRecipeWithIngredients = async (
  userId: string,
  name: string
) => {
  const admin = adminClient()
  const householdId = await getPersonalHouseholdId(userId)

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
