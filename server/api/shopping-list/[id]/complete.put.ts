import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

const BodySchema = z.object({
  // false reopens a list closed by mistake
  completed: z.boolean(),
})

// Closes a shopping list once the shopping is done, or reopens it
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)
  const household = await getUserHousehold(client)

  const shoppingListId = getRequiredUrlParams(event)
  const body = await readValidatedBody(event, BodySchema.parse)

  const completedAt = body.completed ? new Date().toISOString() : null

  const { data, error } = await client
    .from(TableEnum.SHOPPING_LIST)
    .update({ completed_at: completedAt })
    .eq('id', shoppingListId)
    .eq('household_id', household.id)
    .select('completed_at')
    .maybeSingle()

  if (error) {
    throw error
  }

  if (!data) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Shopping list not found',
    })
  }

  return { completedAt: data.completed_at }
})
