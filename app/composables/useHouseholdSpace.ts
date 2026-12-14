import {
  DEFAULT_HOUSEHOLD_SPACE,
  HOUSEHOLD_SPACE_COOKIE,
  type THouseholdSpace,
} from '~~/shared/utils/household-space'

interface IHouseholds {
  personalId: string
  shared: { id: string; name: string } | null
}

/**
 * Space picked in the app (Perso / Foyer), shared by every page and kept in
 * a cookie so it survives a reload.
 */
export default function () {
  // No `default`: the cookie only stores a space the user actually picked
  const cookie = useCookie<THouseholdSpace | undefined>(
    HOUSEHOLD_SPACE_COOKIE,
    {
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    }
  )

  const space = useState<THouseholdSpace>('household-space', () =>
    cookie.value === 'personal' || cookie.value === 'shared'
      ? cookie.value
      : DEFAULT_HOUSEHOLD_SPACE
  )

  const households = useState<IHouseholds | null>('households', () => null)

  const loadHouseholds = async () => {
    if (households.value) return
    try {
      households.value = await $fetch<IHouseholds>('/api/households')
    } catch {
      households.value = null
    }
  }

  const hasShared = computed(() => !!households.value?.shared)

  // Without a household, everything happens in the personal space
  const currentSpace = computed<THouseholdSpace>(() =>
    hasShared.value ? space.value : 'personal'
  )

  const setSpace = (value: THouseholdSpace) => {
    space.value = value
    cookie.value = value
  }

  return {
    currentSpace,
    hasShared,
    households,
    loadHouseholds,
    setSpace,
  }
}
