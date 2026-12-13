<script setup lang="ts">
import {
  HOUSEHOLD_SPACE_LABELS,
  HOUSEHOLD_SPACES,
  type THouseholdSpace,
} from '~~/shared/utils/household-space'

const { currentSpace, hasShared, loadHouseholds, setSpace } =
  useHouseholdSpace()

onMounted(loadHouseholds)

const items = HOUSEHOLD_SPACES.map((value) => ({
  label: HOUSEHOLD_SPACE_LABELS[value],
  value,
  icon:
    value === 'shared'
      ? 'material-symbols:home-outline-rounded'
      : 'material-symbols:person-outline-rounded',
}))

const model = computed({
  get: () => currentSpace.value,
  set: (value: string) => setSpace(value as THouseholdSpace),
})
</script>

<template>
  <UTabs
    v-if="hasShared"
    v-model="model"
    :items="items"
    :content="false"
    size="sm"
    class="w-auto"
  />
</template>
