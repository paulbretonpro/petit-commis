import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { getDeletableRecipe } from '~~/server/functions/recipe-delete'
import { TableEnum } from '~~/shared/types/database-type'

const QuerySchema = z.object({
  // Day of the user (their time zone), YYYY-MM-DD
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

/**
 * Upcoming meals that use the recipe, shown before deleting it.
 * Counts the plannings the user can see (personal and household).
 */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  const recipeId = getRequiredUrlParams(event)
  const user = await getUser(event)
  const household = await getUserHousehold(client)
  const { from } = await getValidatedQuery(event, QuerySchema.parse)

  await getDeletableRecipe(client, recipeId, user, household)

  const { count, error } = await client
    .from(TableEnum.PLANNING)
    .select('id', { count: 'exact', head: true })
    .eq('recipe_id', recipeId)
    .eq('household_id', household.id)
    .gte('date', from)

  if (error) throw error

  return { upcoming: count ?? 0 }
})
