import { serverSupabaseClient } from '#supabase/server'
import useChangeCaseObject from '~/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  await getUser(event)
  const household = await getUserHousehold(client)

  const { data } = await client
    .from(TableEnum.SHOPPING_LIST)
    .select('id, created_at, completed_at')
    .eq('household_id', household.id)
    .order('created_at', { ascending: false })

  const lists = data || []
  const ids = lists.map((list) => list.id)

  // Line count and meals come along so each list can be summed up at a
  // glance. One count per list: a single query over every line would hit
  // the API's 1000-row cap on a long history.
  const [counts, { data: meals }] = await Promise.all([
    Promise.all(
      ids.map(async (id) => {
        const { count } = await client
          .from(TableEnum.SHOPPING_LIST_INGREDIENTS)
          .select('id', { count: 'exact', head: true })
          .eq('shopping_list_id', id)
        return count ?? 0
      })
    ),
    ids.length
      ? client
          .from(TableEnum.SHOPPING_LIST_MEALS)
          .select('shopping_list_id, date, type, recipe_name, note')
          .in('shopping_list_id', ids)
          .order('date', { ascending: true })
          .order('type', { ascending: true })
          .order('id', { ascending: true })
      : Promise.resolve({ data: [] }),
  ])

  return useChangeCaseObject(
    lists.map((list, index) => ({
      ...list,
      item_count: counts[index] ?? 0,
      meals: (meals || [])
        .filter((meal) => meal.shopping_list_id === list.id)
        .map(({ date, type, recipe_name, note }) => ({
          date,
          type,
          recipe_name,
          note,
        })),
    }))
  )
})
