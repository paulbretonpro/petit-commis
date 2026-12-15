import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'

const BodySchema = z.object({
  recipeIds: z.array(z.number().int().positive()).min(1).max(50),
})

/**
 * Adds recipes to a shopping list: they join the list's meals (without a
 * day) and their ingredients are merged into the list.
 */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)

  const shoppingListId = getRequiredUrlParams(event)
  const body = await readValidatedBody(event, BodySchema.parse)

  const { error } = await client.rpc('add_recipes_to_shopping_list', {
    p_shopping_list_id: shoppingListId,
    p_recipe_ids: body.recipeIds,
  })

  if (error) {
    throw createError({
      statusCode: error.code === '42501' ? 404 : 500,
      statusMessage: error.message,
    })
  }

  return { status: 200 }
})
