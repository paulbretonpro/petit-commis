import { serverSupabaseClient } from '#supabase/server'
import useChangeCaseObject from '~/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)
  const household = await getUserHousehold(client)

  const shoppingId = getRequiredUrlParams(event)

  const { data: shoppingList } = await client
    .from(TableEnum.SHOPPING_LIST)
    .select('id, created_at')
    .eq('id', shoppingId)
    .eq('household_id', household.id)
    .single()

  if (!shoppingList) {
    throw new Error('Unauthorized')
  }

  const { data } = await client
    .from(TableEnum.SHOPPING_LIST_INGREDIENTS)
    .select(
      'id, shopping_list_id, quantity, unit, checked, ingredient:ingredients(*), ingredient_name, ingredient_id'
    )
    .eq('shopping_list_id', shoppingId)
    .order('ingredient_name', { ascending: true })
    .order('id', { ascending: true })

  // Ingredients from the recipes first (by name), then the lines added by
  // hand, in the order they were added
  const items = (data || []).sort(
    (a, b) =>
      Number(a.ingredient_id === null) - Number(b.ingredient_id === null) ||
      (a.ingredient_id === null ? a.id - b.id : 0)
  )

  return useChangeCaseObject(items)
})
