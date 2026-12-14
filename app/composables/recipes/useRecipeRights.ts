import type { IRecipe } from '~~/server/api/recipes/type'

type TRecipeRights = Pick<IRecipe, 'ownerId'>

/**
 * What the signed-in user can do with a recipe. Same rule as the API: in a
 * household of several members, only the author can delete a recipe.
 */
export default function (recipe: MaybeRefOrGetter<TRecipeRights>) {
  const user = useSupabaseUser()
  const { isShared, loadHousehold } = useHousehold()

  onMounted(loadHousehold)

  const canDelete = computed(
    () => !isShared.value || toValue(recipe).ownerId === user.value?.id
  )

  return { isShared, canDelete }
}
