import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'

/** Revokes the active invitation code of the user's household */
export default defineEventHandler(async (event) => {
  await getUser(event)
  const client = await serverSupabaseClient<Database>(event)

  const { error } = await client.rpc('revoke_household_invite')

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { status: 'success' }
})
