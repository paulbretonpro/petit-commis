<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  shoppingListId: number
}>()

const toast = useToast()
const loading = ref(false)

const handleDelete = async () => {
  loading.value = true

  try {
    await $fetch(`/api/shopping-list/${props.shoppingListId}`, {
      method: 'DELETE',
    })

    // The lists page reads its data from this key
    clearNuxtData('shopping-list')
    toast.add({
      title: 'Liste supprimée',
      color: 'success',
      icon: 'material-symbols:check-circle-outline-rounded',
    })

    open.value = false
    await navigateTo('/shopping-list', { replace: true })
  } catch {
    toast.add({
      title: 'Liste non supprimée',
      description:
        "La liste de courses n'a pas pu être supprimée. Réessayez dans un instant.",
      color: 'error',
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Supprimer cette liste ?"
    description="Ses articles et ses repas seront supprimés définitivement, pour tout le foyer."
    :dismissible="!loading"
  >
    <template #footer="{ close }">
      <div class="grid grid-cols-2 gap-4 w-full">
        <UButton variant="ghost" block :disabled="loading" @click="close">
          Annuler
        </UButton>
        <UButton color="error" block :loading @click="handleDelete">
          Supprimer
        </UButton>
      </div>
    </template>
  </UModal>
</template>
