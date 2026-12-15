import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

const BodySchema = z.object({
  // Days of the planning to build the list from. Without any, the list is
  // created empty (from the shopping list page) and filled by hand.
  dates: z.array(z.string()).optional(),
})

/**
 * Creates a shopping list for the household: built from the planning when
 * days are given, empty otherwise.
 */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  const user = await getUser(event)

  const body = await readBody(event)
  const parsed = BodySchema.safeParse(body)

  if (!parsed.success) {
    return { status: 400, body: { error: 'Missing dates array' } }
  }

  const household = await getUserHousehold(client)

  if (!parsed.data.dates?.length) {
    const { data, error } = await client
      .from(TableEnum.SHOPPING_LIST)
      .insert({ household_id: household.id, user_id: user.id })
      .select('id')
      .single()

    if (error) {
      return { status: 500, body: { error: error.message } }
    }

    return {
      status: 200,
      body: {
        message: 'Shopping list created successfully',
        shoppingListId: data.id,
      },
    }
  }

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
