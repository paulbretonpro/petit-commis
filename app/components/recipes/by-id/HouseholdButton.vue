<script setup lang="ts">
import type { TRecipeWithIngredientSteps } from '~~/server/api/recipes/type'

const props = defineProps<{
  recipe: TRecipeWithIngredientSteps
}>()

const toast = useToast()
const user = useSupabaseUser()
const { households, loadHouseholds } = useHouseholdSpace()
const { clearCache } = useRecipesStore()

onMounted(loadHouseholds)

const loading = ref(false)

const isShared = computed(
  () =>
    !!households.value?.shared &&
    props.recipe.householdId === households.value.shared.id
)

// Only the author can take a recipe back from the household
const canMove = computed(
  () =>
    !!households.value?.shared &&
    (!isShared.value || props.recipe.ownerId === user.value?.id)
)

const handleMove = async () => {
  loading.value = true
  const space = isShared.value ? 'personal' : 'shared'

  try {
    await $fetch(`/api/recipes/${props.recipe.id}/household`, {
      method: 'PUT',
      body: { space },
    })

    clearCache()
    await refreshNuxtData(`recipe-${props.recipe.id}`)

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
    loading.value = false
  }
}
</script>

<template>
  <UBadge
    v-if="households?.shared && !isShared"
    label="Privée"
    icon="material-symbols:lock-outline"
    color="neutral"
    variant="subtle"
  />
  <UButton
    v-if="canMove"
    :label="isShared ? 'Retirer du foyer' : 'Ajouter au foyer'"
    :icon="
      isShared
        ? 'material-symbols:lock-outline'
        : 'material-symbols:home-outline-rounded'
    "
    variant="soft"
    color="neutral"
    size="sm"
    :loading="loading"
    @click="handleMove"
  />
</template>
