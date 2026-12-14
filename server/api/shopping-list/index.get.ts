import { serverSupabaseClient } from '#supabase/server'
import useChangeCaseObject from '~/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)
  const household = await getUserHousehold(client)

  const { data } = await client
    .from(TableEnum.SHOPPING_LIST)
    .select('id, created_at')
    .eq('household_id', household.id)
    .order('created_at', { ascending: false })

  return useChangeCaseObject(data || [])
})
