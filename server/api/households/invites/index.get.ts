import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'

/** Active invitation code of the user's household, or null */
export default defineEventHandler(async (event) => {
  await getUser(event)
  const client = await serverSupabaseClient<Database>(event)
  const household = await getUserHousehold(client)

  const { data, error } = await client
    .from('household_invites')
    .select('code, expires_at')
    .eq('household_id', household.id)
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data ? { code: data.code, expiresAt: data.expires_at } : null
})
