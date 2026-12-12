import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import useChangeCaseObject from '~/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { TableEnum } from '~~/shared/types/database-type'
import { RECIPES_PAGE_SIZE } from '~~/shared/utils/recipes-pagination'

const ParamsSchema = z.object({
  search: z.string().nullish(),
  ingredientIds: z.array(z.number()).default([]),
  categoryId: z.string().nullish(),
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
    .select(
      `
      *,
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

  if (params.page !== undefined) {
    const from = params.page * params.pageSize
    query.range(from, from + params.pageSize - 1)
  }

  const { data } = await query

  return useChangeCaseObject(data)
})
