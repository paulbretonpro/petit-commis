import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'

/**
 * New invitation code for the user's household, valid 48 hours. It replaces
 * the active one.
 */
export default defineEventHandler(async (event) => {
  await getUser(event)
  const client = await serverSupabaseClient<Database>(event)

  const { data, error } = await client.rpc('create_household_invite').single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { code: data.code, expiresAt: data.expires_at }
})
