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

  const params = getQuery<{
    date_start: string
    date_end: string
    with_resources?: boolean
    space?: string
  }>(event)

  if (!params.date_start || !params.date_end) {
    throw new Error('Missing params date start or date end')
  }
  // Planning of the requested space (personal or household)
  const households = await getUserHouseholds(client)
  const householdId = getSpaceHouseholdId(
    households,
    getRequestedSpace(event, params.space)
  )

  // The planning only shows the recipe name, so the full recipe
  // (content, description...) is not sent
  const { data } = await client
    .from(TableEnum.PLANNING)
    .select(params.with_resources ? '*, recipe:recipes(id, name)' : '*')
    .eq('household_id', householdId)
    .gte('date', params.date_start)
    .lte('date', params.date_end)

  return useChangeCaseObject(data || [])
})
