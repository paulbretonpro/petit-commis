import { serverSupabaseClient } from '#supabase/server'
import useChangeCaseObject from '~/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import {
  getRequestedSpace,
  getSpaceHouseholdId,
  getUserHouseholds,
} from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)
  const households = await getUserHouseholds(client)
  const { space } = getQuery<{ space?: string }>(event)
  const householdId = getSpaceHouseholdId(
    households,
    getRequestedSpace(event, space)
  )

  const { data } = await client
    .from(TableEnum.SHOPPING_LIST)
    .select('id, created_at')
    .eq('household_id', householdId)
    .order('created_at', { ascending: false })

  return useChangeCaseObject(data || [])
})
