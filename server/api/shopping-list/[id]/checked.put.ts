import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

const BodySchema = z.object({
  checked: z.boolean(),
  // Lines to tick or untick; every line of the list when left out
  itemIds: z.array(z.number().int().positive()).min(1).max(500).optional(),
})

// Saves the ticks of a shopping list, seen by the whole household
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)
  const household = await getUserHousehold(client)

  const shoppingListId = getRequiredUrlParams(event)
  const body = await readValidatedBody(event, BodySchema.parse)

  const { data: shoppingList } = await client
    .from(TableEnum.SHOPPING_LIST)
    .select('id')
    .eq('id', shoppingListId)
    .eq('household_id', household.id)
    .single()

  if (!shoppingList) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Shopping list not found',
    })
  }

  let query = client
    .from(TableEnum.SHOPPING_LIST_INGREDIENTS)
    .update({ checked: body.checked })
    .eq('shopping_list_id', shoppingListId)
    // Only the lines that change: fewer live updates for the others
    .neq('checked', body.checked)

  if (body.itemIds) {
    query = query.in('id', body.itemIds)
  }

  const { error } = await query

  if (error) {
    throw error
  }

  return { checked: body.checked }
})
