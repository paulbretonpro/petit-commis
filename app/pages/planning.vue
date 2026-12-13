<script setup lang="ts">
const toast = useToast()
const { currentSpace } = useHouseholdSpace()
const { isMobile } = useDevice()
const { isEditMode, nbSelectedDays, selectedDay } = storeToRefs(
  useShoppingListStore()
)

const boutonLabel = computed(() => {
  return nbSelectedDays.value > 0
    ? `Terminer (${nbSelectedDays.value})`
    : 'Terminer'
})

const handleCancel = () => {
  selectedDay.value = []
  isEditMode.value = false
}

const submitting = ref(false)

const handleSubmit = async () => {
  if (!nbSelectedDays.value) {
    toast.add({
      title: 'Aucun jour sélectionné',
      description:
        'Sélectionnez au moins un jour du planning pour créer la liste de courses.',
      color: 'warning',
    })
    return
  }

  submitting.value = true

  try {
    const response = await $fetch<{ status: number }>('/api/shopping-list', {
      method: 'POST',
      body: {
        dates: selectedDay.value.map((day) => day.toString()),
        space: currentSpace.value,
      },
    })

    // The endpoint reports failures in its body instead of the HTTP status
    if (response.status !== 200) {
      throw new Error('Shopping list creation failed')
    }

    selectedDay.value = []
    isEditMode.value = false
    await navigateTo('/shopping-list')
  } catch {
    toast.add({
      title: 'Liste de courses non créée',
      description:
        "La liste de courses n'a pas pu être créée. Vos jours restent sélectionnés, réessayez dans un instant.",
      color: 'error',
    })
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Planning">
      <div class="flex gap-4 justify-end items-center">
        <HouseholdSpaceSwitch />
        <UButton
          v-if="!isEditMode"
          variant="soft"
          color="neutral"
          label="Créer"
          icon="material-symbols:add-rounded"
          @click="
            () => {
              isEditMode = true
            }
          "
        />

        <template v-if="isEditMode">
          <UButton variant="ghost" @click="handleCancel">Annuler</UButton>
          <UButton
            :label="boutonLabel"
            :loading="submitting"
            @click="handleSubmit"
          />
        </template>
      </div>
    </PageHeader>
    <LazyPlanningMobile v-if="isMobile" />
    <LazyPlanningDesktop v-else :edit-mode="isEditMode" />
  </div>
</template>
