import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'

const BodySchema = z.object({
  dates: z.array(z.string()).min(1),
})

/**
 * Builds a shopping list from the household planning: the list belongs to
 * the household too.
 */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)

  const body = await readBody(event)
  const parsed = BodySchema.safeParse(body)

  if (!parsed.success) {
    return { status: 400, body: { error: 'Missing dates array' } }
  }

  const household = await getUserHousehold(client)

  const { data, error } = await client.rpc(
    'generate_and_insert_shopping_list',
    {
      p_household_id: household.id,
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
