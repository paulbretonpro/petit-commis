/**
 * A user works in one of two spaces: their personal space, or the household
 * they share with someone. Planning and shopping lists belong to one space;
 * recipes too, and personal recipes can be moved to the household.
 */
export const HOUSEHOLD_SPACES = ['personal', 'shared'] as const

export type THouseholdSpace = (typeof HOUSEHOLD_SPACES)[number]

/** Cookie holding the space picked in the app (read by the API too). */
export const HOUSEHOLD_SPACE_COOKIE = 'pc-space'

export const HOUSEHOLD_SPACE_LABELS: Record<THouseholdSpace, string> = {
  personal: 'Perso',
  shared: 'Foyer',
}
