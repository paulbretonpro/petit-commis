<script setup lang="ts">
import type { CalendarDate } from '@internationalized/date'
import type { IPlanning } from '~~/server/api/planning/type'
import type { IRecipe } from '~~/server/api/recipes/type'

const open = defineModel<boolean>({ required: true })

defineProps<{
  day: CalendarDate
  recipes:
    | { lunch: IPlanning | undefined; dinner: IPlanning | undefined }
    | undefined
}>()

const emit = defineEmits<{
  'planning-has-updated': []
}>()

enum PlanningTypeEnum {
  LUNCH,
  DINNER,
}

const toast = useToast()

const allRecipes = ref<IRecipe[]>([])
const loadingRecipes = ref(false)

// Its own fetch: the recipes store holds the filters of the recipes page
const fetchRecipes = async () => {
  loadingRecipes.value = true
  try {
    allRecipes.value = await $fetch<IRecipe[]>('/api/recipes')
  } catch {
    toast.add({
      title: 'Recettes non chargées',
      description:
        "Vos recettes n'ont pas pu être chargées. Réessayez dans un instant.",
      color: 'error',
    })
  } finally {
    loadingRecipes.value = false
  }
}

watch(
  open,
  (value) => {
    if (value) fetchRecipes()
  },
  { immediate: true }
)
</script>

<template>
  <UModal v-model:open="open" title="Modifier">
    <template #body>
      <div class="flex flex-col gap-4">
        <PlanningCardRecipeDay
          :type="PlanningTypeEnum.LUNCH"
          :day
          :planning="recipes?.lunch"
          :recipes="allRecipes"
          :loading-recipes
          @planning-has-updated="emit('planning-has-updated')"
        />

        <PlanningCardRecipeDay
          :type="PlanningTypeEnum.DINNER"
          :day
          :planning="recipes?.dinner"
          :recipes="allRecipes"
          :loading-recipes
          @planning-has-updated="emit('planning-has-updated')"
        />
      </div>
    </template>
  </UModal>
</template>
