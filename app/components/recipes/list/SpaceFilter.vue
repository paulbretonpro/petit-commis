<script setup lang="ts">
import type { THouseholdSpace } from '~~/shared/utils/household-space'

const { filters } = storeToRefs(useRecipesStore())
const { hasShared, households, loadHouseholds } = useHouseholdSpace()

onMounted(loadHouseholds)

// No household (or left it): the filter makes no sense, drop it
watch(
  households,
  (value) => {
    if (value && !value.shared) filters.value.space = undefined
  },
  { immediate: true }
)

const spaceItems = [
  { label: 'Toutes', value: 'all' },
  {
    label: 'Privées',
    value: 'personal',
    icon: 'material-symbols:lock-outline',
  },
  {
    label: 'Foyer',
    value: 'shared',
    icon: 'material-symbols:home-outline-rounded',
  },
]

const space = computed({
  get: () => filters.value.space ?? 'all',
  set: (value: string) => {
    filters.value.space =
      value === 'all' ? undefined : (value as THouseholdSpace)
  },
})
</script>

<template>
  <UFormField
    v-if="hasShared"
    label="Recettes"
    help="Les privées ne sont visibles que par vous"
  >
    <UTabs
      v-model="space"
      :items="spaceItems"
      :content="false"
      size="sm"
      class="w-full"
    />
  </UFormField>
</template>
