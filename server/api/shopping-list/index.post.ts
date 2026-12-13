import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import {
  getRequestedSpace,
  getSpaceHouseholdId,
  getUserHouseholds,
} from '~~/server/functions/household'
import { HOUSEHOLD_SPACES } from '~~/shared/utils/household-space'

const BodySchema = z.object({
  dates: z.array(z.string()).min(1),
  space: z.enum(HOUSEHOLD_SPACES).optional(),
})

/**
 * Builds a shopping list from the planning of one space: the list belongs
 * to that same space.
 */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)

  const body = await readBody(event)
  const parsed = BodySchema.safeParse(body)

  if (!parsed.success) {
    return { status: 400, body: { error: 'Missing dates array' } }
  }

  const households = await getUserHouseholds(client)
  const householdId = getSpaceHouseholdId(
    households,
    getRequestedSpace(event, parsed.data.space)
  )

  const { data, error } = await client.rpc(
    'generate_and_insert_shopping_list',
    {
      p_household_id: householdId,
      p_dates: parsed.data.dates,
    }
  )

  if (error) {
    return { status: 500, body: { error: error.message } }
  }

  return {
    status: 200,
    body: {
      message: 'Shopping list generated successfully',
      shoppingListId: data,
    },
  }
})
