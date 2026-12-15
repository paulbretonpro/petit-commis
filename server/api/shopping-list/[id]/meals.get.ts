import { serverSupabaseClient } from '#supabase/server'
import useChangeCaseObject from '~/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

/**
 * Meals the shopping list was built from, in planning order, then the
 * recipes added from the list itself. Lists created before meals were
 * recorded return an empty array.
 */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)
  const household = await getUserHousehold(client)

  const shoppingId = getRequiredUrlParams(event)

  const { data: shoppingList } = await client
    .from(TableEnum.SHOPPING_LIST)
    .select('id')
    .eq('id', shoppingId)
    .eq('household_id', household.id)
    .single()

  if (!shoppingList) {
    throw new Error('Unauthorized')
  }

  const { data, error } = await client
    .from(TableEnum.SHOPPING_LIST_MEALS)
    .select('id, date, type, recipe_id, recipe_name, note')
    .eq('shopping_list_id', shoppingId)
    .order('date', { ascending: true })
    .order('type', { ascending: true })
    // Recipes added by hand have no day: they keep the order they were added
    .order('id', { ascending: true })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return useChangeCaseObject(data || [])
})
