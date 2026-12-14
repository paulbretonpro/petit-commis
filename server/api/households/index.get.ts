import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'

export default defineEventHandler(async (event) => {
  await getUser(event)
  const client = await serverSupabaseClient<Database>(event)

  const household = await getUserHousehold(client)

  return {
    id: household.id,
    name: household.name,
    memberCount: household.memberIds.length,
  }
})
