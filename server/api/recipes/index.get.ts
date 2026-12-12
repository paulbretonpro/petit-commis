import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import useChangeCaseObject from '~/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { TableEnum } from '~~/shared/types/database-type'
import { RECIPES_PAGE_SIZE } from '~~/shared/utils/recipes-pagination'

/** Number of days without being planned for a recipe to count as "ça fait longtemps". */
const NOT_RECENT_DAYS = 30

const PLANNING_TYPE_BY_MEAL = { lunch: 0, dinner: 1 } as const

const ParamsSchema = z.object({
  search: z.string().nullish(),
  ingredientIds: z.array(z.number()).default([]),
  categoryId: z.string().nullish(),
  mealType: z.enum(['lunch', 'dinner']).nullish(),
  notRecent: z
    .enum(['true', 'false'])
    .nullish()
    .transform((value) => value === 'true'),
  // Pagination (optional): when `page` is omitted, every recipe is returned,
  // so callers that need the full list (planning, home search) keep working.
  page: z.coerce.number().int().min(0).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).default(RECIPES_PAGE_SIZE),
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  const user = await getUser(event)

  const params = await getValidatedQuery(event, ParamsSchema.parse)

  const query = client
    .from(TableEnum.RECIPES)
    // Only the columns the list cards use: `content` and `description`
    // can be long and are loaded by the recipe page itself.
    .select(
      `
      id,
      name,
      nb_persons,
      category_id,
      has_image,
      image_path,
      created_at,
      category:categories(
        id,
        name
      )
    `
    )
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })
    // Tie-breaker so pages stay stable when two recipes share a timestamp
    .order('id', { ascending: false })

  if (params.search) {
    query.ilike('name', `%${params.search}%`)
  }

  if (params.categoryId) {
    query.eq('category_id', Number(params.categoryId))
  }

  // "Midi" / "Soir": recipes already planned at least once for that meal
  if (params.mealType) {
    const { data: planned, error } = await client
      .from(TableEnum.PLANNING)
      .select('recipe_id')
      .eq('user_id', user.id)
      .eq('type', PLANNING_TYPE_BY_MEAL[params.mealType])
      .not('recipe_id', 'is', null)

    if (error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }

    const recipeIds = [...new Set(planned.map((p) => p.recipe_id as number))]

    if (!recipeIds.length) {
      return []
    }

    query.in('id', recipeIds)
  }

  // "Ça fait longtemps": recipes not planned during the last NOT_RECENT_DAYS days
  if (params.notRecent) {
    const since = new Date()
    since.setDate(since.getDate() - NOT_RECENT_DAYS)

    const { data: recent, error } = await client
      .from(TableEnum.PLANNING)
      .select('recipe_id')
      .eq('user_id', user.id)
      .gte('date', since.toISOString().slice(0, 10))
      .not('recipe_id', 'is', null)

    if (error) {
      throw createError({ statusCode: 500, statusMessage: error.message })
    }

    const recentIds = [...new Set(recent.map((p) => p.recipe_id as number))]

    if (recentIds.length) {
      query.not('id', 'in', `(${recentIds.join(',')})`)
    }
  }

  if (params.page !== undefined) {
    const from = params.page * params.pageSize
    query.range(from, from + params.pageSize - 1)
  }

  const { data, error } = await query

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return useChangeCaseObject(data)
})
