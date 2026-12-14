import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'

/**
 * Leaves the shared household: the user starts again alone, in an empty
 * household. Recipes, planning and lists stay with the other members.
 */
export default defineEventHandler(async (event) => {
  await getUser(event)
  const client = await serverSupabaseClient<Database>(event)

  const { data, error } = await client.rpc('leave_household')

  if (error) {
    if (error.code === '22023') {
      throw createError({
        statusCode: 409,
        statusMessage: 'Tu es seul dans ton foyer',
      })
    }
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { status: 'left', householdId: data }
})
