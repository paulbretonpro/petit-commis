import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { getUserHouseholds } from '~~/server/functions/household'

export default defineEventHandler(async (event) => {
  await getUser(event)
  const client = await serverSupabaseClient<Database>(event)

  const households = await getUserHouseholds(client)

  return {
    personalId: households.personal,
    shared: households.shared,
  }
})
