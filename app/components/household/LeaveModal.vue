<script setup lang="ts">
const open = defineModel<boolean>('open', { default: false })

const toast = useToast()
const { household, leaveHousehold } = useHousehold()
const leaving = ref(false)

const handleLeave = async () => {
  leaving.value = true
  try {
    await leaveHousehold()
  } catch (e) {
    toast.add({
      title: 'Impossible de quitter le foyer',
      description:
        (e as { statusMessage?: string })?.statusMessage ??
        'Réessaie dans un instant.',
      color: 'error',
    })
    leaving.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="`Quitter « ${household?.name} » ?`"
    :dismissible="!leaving"
  >
    <template #body>
      <p class="text-sm text-muted">
        Les recettes, le planning et les listes de courses restent au foyer :
        les autres membres ne perdent rien. Tu repars seul, avec un foyer vide.
        Pour revenir, il te faudra un nouveau code.
      </p>
    </template>
    <template #footer="{ close }">
      <div class="grid grid-cols-2 gap-3 w-full">
        <UButton variant="ghost" block :disabled="leaving" @click="close">
          Annuler
        </UButton>
        <UButton
          color="error"
          block
          :loading="leaving"
          icon="material-symbols:logout-rounded"
          @click="handleLeave"
        >
          Quitter
        </UButton>
      </div>
    </template>
  </UModal>
</template>
