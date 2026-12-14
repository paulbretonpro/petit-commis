import type { SupabaseClient } from '@supabase/supabase-js'
import type { H3Event } from 'h3'
import type { Database } from '~~/database.types'
import {
  DEFAULT_HOUSEHOLD_SPACE,
  HOUSEHOLD_SPACE_COOKIE,
  HOUSEHOLD_SPACES,
  type THouseholdSpace,
} from '~~/shared/utils/household-space'

export interface IUserHouseholds {
  personal: string
  shared: { id: string; name: string } | null
  /** Every household the user can read */
  ids: string[]
}

/**
 * Households of the signed-in user. RLS only returns the ones they belong to.
 */
export const getUserHouseholds = async (
  client: SupabaseClient<Database>
): Promise<IUserHouseholds> => {
  const { data, error } = await client
    .from('households')
    .select('id, kind, name')

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const personal = data.find((household) => household.kind === 'personal')
  const shared = data.find((household) => household.kind === 'shared')

  if (!personal) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Espace personnel introuvable',
    })
  }

  return {
    personal: personal.id,
    shared: shared ? { id: shared.id, name: shared.name } : null,
    ids: data.map((household) => household.id),
  }
}

const isSpace = (value: unknown): value is THouseholdSpace =>
  HOUSEHOLD_SPACES.includes(value as THouseholdSpace)

/**
 * Space asked for by the request: an explicit value first, otherwise the
 * space picked in the app (cookie), otherwise the household.
 */
export const getRequestedSpace = (
  event: H3Event,
  explicit?: unknown
): THouseholdSpace => {
  if (isSpace(explicit)) return explicit

  const cookie = getCookie(event, HOUSEHOLD_SPACE_COOKIE)
  return isSpace(cookie) ? cookie : DEFAULT_HOUSEHOLD_SPACE
}

/**
 * Household id for a space. Falls back to the personal space when the user
 * has no shared household yet.
 */
export const getSpaceHouseholdId = (
  households: IUserHouseholds,
  space: THouseholdSpace
) =>
  space === 'shared' && households.shared
    ? households.shared.id
    : households.personal
