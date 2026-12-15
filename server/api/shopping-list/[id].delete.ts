import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

/**
 * Deletes a shopping list of the household. Its lines and meals go with it
 * (on delete cascade).
 */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)
  const household = await getUserHousehold(client)

  const shoppingListId = getRequiredUrlParams(event)

  const { data, error } = await client
    .from(TableEnum.SHOPPING_LIST)
    .delete()
    .eq('id', shoppingListId)
    .eq('household_id', household.id)
    .select('id')

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  if (!data?.length) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Shopping list not found',
    })
  }

  return { status: 200 }
})
