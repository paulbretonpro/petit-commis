<script setup lang="ts">
import { HOUSEHOLD_NAME_MAX_LENGTH } from '~~/shared/utils/household-invite'

const open = defineModel<boolean>('open', { default: false })

const toast = useToast()
const { household, renameHousehold } = useHousehold()

const name = ref('')
const saving = ref(false)

watch(open, (value) => {
  if (value) name.value = household.value?.name ?? ''
})

const handleSave = async () => {
  if (!name.value.trim()) return
  saving.value = true
  try {
    await renameHousehold(name.value.trim())
    open.value = false
  } catch {
    toast.add({
      title: 'Nom non enregistré',
      description: 'Réessaie dans un instant.',
      color: 'error',
    })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" title="Renommer le foyer">
    <template #body>
      <UForm :state="{ name }" class="flex flex-col gap-4" @submit="handleSave">
        <UFormField label="Nom du foyer">
          <UInput
            v-model="name"
            :maxlength="HOUSEHOLD_NAME_MAX_LENGTH"
            class="w-full"
            size="lg"
            autofocus
          />
        </UFormField>
        <UButton
          type="submit"
          block
          size="lg"
          :loading="saving"
          :disabled="!name.trim()"
        >
          Enregistrer
        </UButton>
      </UForm>
    </template>
  </UModal>
</template>
