export interface IHouseholdMember {
  email: string
  isMe: boolean
  joinedAt: string
}

export interface IHousehold {
  id: string
  name: string
  memberCount: number
  members: IHouseholdMember[]
}

export interface IHouseholdInvite {
  code: string
  expiresAt: string
}

export interface IHouseholdInvitePreview {
  status: 'ok' | 'already_member' | 'not_alone' | 'full'
  householdName: string | null
  memberCount: number | null
  members: string[]
}

/**
 * Household of the signed-in user, loaded once and shared by every page.
 * Every user has one: alone, they are its only member.
 */
export default function () {
  const household = useState<IHousehold | null>('household', () => null)

  const fetchHousehold = async () => {
    try {
      household.value = await $fetch<IHousehold>('/api/households')
    } catch {
      household.value = null
    }
  }

  const loadHousehold = async () => {
    if (household.value) return
    await fetchHousehold()
  }

  /** Several people cook together in this household */
  const isShared = computed(() => (household.value?.memberCount ?? 0) > 1)

  const renameHousehold = async (name: string) => {
    await $fetch('/api/households', { method: 'PUT', body: { name } })
    if (household.value) household.value = { ...household.value, name }
  }

  /**
   * After joining or leaving a household every recipe, planning and list
   * changes: drop what was loaded, then start again from the home page.
   */
  const resetAfterHouseholdChange = async () => {
    useRecipesStore().clearCache()
    clearNuxtData()
    household.value = null
    await fetchHousehold()
    await navigateTo('/home')
  }

  /** Back to a household of one, empty */
  const leaveHousehold = async () => {
    await $fetch('/api/households/leave', { method: 'POST' })
    await resetAfterHouseholdChange()
  }

  return {
    fetchHousehold,
    leaveHousehold,
    resetAfterHouseholdChange,
    household,
    isShared,
    loadHousehold,
    renameHousehold,
  }
}
