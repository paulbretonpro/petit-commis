import type { IRecipe } from '~~/server/api/recipes/type'

type TRecipeSpace = Pick<IRecipe, 'id' | 'householdId' | 'ownerId'>

/**
 * Rights and "move to / out of the household" action on a recipe, shared by
 * the desktop buttons and the mobile action bar.
 */
export default function (recipe: MaybeRefOrGetter<TRecipeSpace>) {
  const toast = useToast()
  const user = useSupabaseUser()
  const { households, loadHouseholds } = useHouseholdSpace()
  const { clearCache } = useRecipesStore()

  onMounted(loadHouseholds)

  const moving = ref(false)

  const isShared = computed(
    () =>
      !!households.value?.shared &&
      toValue(recipe).householdId === households.value.shared.id
  )

  // Only the author can take a recipe back from the household
  const canMove = computed(
    () =>
      !!households.value?.shared &&
      (!isShared.value || toValue(recipe).ownerId === user.value?.id)
  )

  // Same rule as the API: in the household, only the author can delete
  const canDelete = computed(
    () => !isShared.value || toValue(recipe).ownerId === user.value?.id
  )

  const handleMove = async () => {
    const { id } = toValue(recipe)
    moving.value = true
    const space = isShared.value ? 'personal' : 'shared'

    try {
      await $fetch(`/api/recipes/${id}/household`, {
        method: 'PUT',
        body: { space },
      })

      clearCache()
      await refreshNuxtData(`recipe-${id}`)

      toast.add({
        title: 'Succès',
        description:
          space === 'shared'
            ? 'La recette est maintenant dans le foyer'
            : 'La recette est de nouveau privée',
        color: 'success',
      })
    } catch (e) {
      const message = (e as { statusMessage?: string })?.statusMessage
      toast.add({
        title: 'Recette non déplacée',
        description: message ?? 'Réessayez dans un instant.',
        color: 'error',
      })
    } finally {
      moving.value = false
    }
  }

  return { households, isShared, canMove, canDelete, moving, handleMove }
}
