<script setup lang="ts">
// Planning actions (household space switch and shopping list creation) sit
// in a footer: a bar fixed to the bottom of the screen on mobile, like the
// recipe page action bar, and a bar stuck to the bottom of the page on
// desktop, so they stay within reach while scrolling the planning.
defineProps<{
  submitting: boolean
}>()

const emit = defineEmits<{
  cancel: []
  submit: []
}>()

const { isMobile } = useDevice()
const { isEditMode, nbSelectedDays } = storeToRefs(useShoppingListStore())

const submitLabel = computed(() =>
  nbSelectedDays.value > 0
    ? `Terminer (${nbSelectedDays.value})`
    : 'Terminer'
)

const size = computed(() => (isMobile.value ? 'lg' : 'md'))
</script>

<template>
  <div
    class="z-40 flex items-center gap-3 border-t border-default bg-default/95 backdrop-blur"
    :class="
      isMobile
        ? 'fixed bottom-0 inset-x-0 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'
        : 'sticky bottom-0 py-4'
    "
  >
    <HouseholdSpaceSwitch />

    <div class="ml-auto flex items-center gap-3">
      <UButton
        v-if="!isEditMode"
        label="Créer"
        icon="material-symbols:add-rounded"
        :size
        @click="isEditMode = true"
      />

      <template v-else>
        <UButton
          variant="ghost"
          label="Annuler"
          :size
          @click="emit('cancel')"
        />
        <UButton
          :label="submitLabel"
          :loading="submitting"
          :size
          @click="emit('submit')"
        />
      </template>
    </div>
  </div>
</template>
