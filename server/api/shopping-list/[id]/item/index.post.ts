import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

const BodySchema = z.object({
  name: z.string().trim().min(1).max(120),
})

// Adds a free-text line (e.g. "papier toilette") to a shopping list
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

  const { data, error } = await client
    .from(TableEnum.SHOPPING_LIST_INGREDIENTS)
    .insert({
      shopping_list_id: shoppingListId,
      ingredient_name: body.name,
      ingredient_id: null,
      quantity: null,
      unit: null,
    })
    .select('id')
    .single()

  if (error) {
    throw error
  }

  return data
})
