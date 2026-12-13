<script setup lang="ts">
import type { TRecipeWithIngredientSteps } from '~~/server/api/recipes/type'

const props = withDefaults(
  defineProps<{
    recipe: TRecipeWithIngredientSteps
    /** Opened from elsewhere (mobile action bar menu) with v-model:open */
    withoutTrigger?: boolean
  }>(),
  { withoutTrigger: false }
)

const open = defineModel<boolean>('open', { default: false })

const toast = useToast()
const { isMobile } = useDevice()
const { clearCache } = useRecipesStore()
const { isShared, canDelete } = useRecipeSpaceActions(() => props.recipe)

const loading = ref(false)
const upcoming = ref<number | null>(null)

// Upcoming meals that use the recipe, to warn before deleting
watch(open, async (isOpen) => {
  if (!isOpen) return
  upcoming.value = null
  try {
    const { upcoming: count } = await $fetch<{ upcoming: number }>(
      `/api/recipes/${props.recipe.id}/planning`,
      { query: { from: today().toString() } }
    )
    upcoming.value = count
  } catch {
    upcoming.value = 0
  }
})

const handleDelete = async () => {
  loading.value = true

  try {
    await $fetch(`/api/recipes/${props.recipe.id}`, { method: 'DELETE' })

    clearCache()
    clearNuxtData([`recipe-${props.recipe.id}`, 'favorite-recipes'])

    toast.add({
      title: 'Recette supprimée',
      description: `« ${props.recipe.name} » a été supprimée`,
      color: 'success',
    })

    open.value = false
    await navigateTo('/recipes', { replace: true })
  } catch (e) {
    const message = (e as { statusMessage?: string })?.statusMessage
    toast.add({
      title: 'Recette non supprimée',
      description: message ?? 'Réessayez dans un instant.',
      color: 'error',
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UModal
    v-if="canDelete"
    v-model:open="open"
    title="Supprimer la recette ?"
    :dismissible="!loading"
  >
    <template v-if="!withoutTrigger" #default>
      <UButton
        icon="material-symbols:delete-outline-rounded"
        :label="isMobile ? undefined : 'Supprimer'"
        color="error"
        variant="soft"
        aria-label="Supprimer la recette"
      />
    </template>

    <template #body>
      <div class="flex flex-col gap-4">
        <p>
          « {{ recipe.name }} » sera supprimée définitivement, avec ses
          ingrédients, ses étapes et sa photo.
          <template v-if="isShared">
            Elle disparaîtra aussi pour les autres membres du foyer.
          </template>
        </p>

        <USkeleton v-if="upcoming === null" class="h-12 w-full" />
        <UAlert
          v-else-if="upcoming > 0"
          color="warning"
          variant="subtle"
          icon="material-symbols:calendar-month-outline-rounded"
          :title="`Prévue pour ${upcoming} repas à venir`"
          :description="
            upcoming > 1
              ? 'Ces repas seront retirés du planning.'
              : 'Ce repas sera retiré du planning.'
          "
        />
      </div>
    </template>

    <template #footer="{ close }">
      <div class="grid grid-cols-2 gap-4 w-full">
        <UButton variant="ghost" block :disabled="loading" @click="close">
          Annuler
        </UButton>
        <UButton
          color="error"
          block
          :loading
          :disabled="upcoming === null"
          @click="handleDelete"
        >
          Supprimer
        </UButton>
      </div>
    </template>
  </UModal>
</template>
