/**
 * A user works in one of two spaces: their personal space, or the household
 * they share with someone. Planning and shopping lists belong to one space;
 * recipes too, and personal recipes can be moved to the household.
 */
/** Household first: it is the default space, so it leads every switch */
export const HOUSEHOLD_SPACES = ['shared', 'personal'] as const

export type THouseholdSpace = (typeof HOUSEHOLD_SPACES)[number]

/**
 * Cookie holding the space picked in the app (read by the API too).
 * Renamed from `pc-space`, which stored the old "Perso" default for everyone:
 * the new name lets every user start on the household again.
 */
export const HOUSEHOLD_SPACE_COOKIE = 'pc-household-space'

/** Space used until the user picks one: the household comes first */
export const DEFAULT_HOUSEHOLD_SPACE: THouseholdSpace = 'shared'

export const HOUSEHOLD_SPACE_LABELS: Record<THouseholdSpace, string> = {
  personal: 'Perso',
  shared: 'Foyer',
}
