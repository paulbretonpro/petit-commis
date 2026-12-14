interface IHousehold {
  id: string
  name: string
  memberCount: number
}

/**
 * Household of the signed-in user, loaded once and shared by every page.
 * Every user has one: alone, they are its only member.
 */
export default function () {
  const household = useState<IHousehold | null>('household', () => null)

  const loadHousehold = async () => {
    if (household.value) return
    try {
      household.value = await $fetch<IHousehold>('/api/households')
    } catch {
      household.value = null
    }
  }

  /** Several people cook together in this household */
  const isShared = computed(() => (household.value?.memberCount ?? 0) > 1)

  return { household, isShared, loadHousehold }
}
