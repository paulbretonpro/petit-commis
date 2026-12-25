<script setup lang="ts">
import { UDrawer, UModal } from '#components'
import type { CalendarDate } from '@internationalized/date'
import type { IPlanning } from '~~/server/api/planning/type'

const props = defineProps<{
  day: CalendarDate
  planning: IPlanning | undefined
  type: number
}>()

const emit = defineEmits<{
  'note-has-created': []
}>()

const toast = useToast()

const open = ref(false)

// Same container as the day editor it opens from: a drawer stacked on the
// day's one on a phone, a modal elsewhere
const { isMobile } = useDevice()
const container = computed(() => (isMobile.value ? UDrawer : UModal))
const containerProps = computed(() => (isMobile.value ? { nested: true } : {}))

const newNote = ref<string | undefined>(props.planning?.note)
const loading = ref(false)

const handleAddNote = async () => {
  loading.value = true
  try {
    if (props.planning?.id) {
      await $fetch(`/api/planning/${props.planning.id}`, {
        method: 'PUT',
        body: {
          note: newNote.value,
        },
      })
    } else {
      await $fetch('/api/planning', {
        method: 'POST',
        body: {
          date: props.day.toString(),
          type: props.type,
          note: newNote.value,
        },
      })
    }

    emit('note-has-created')
    open.value = false
  } catch {
    toast.add({
      title: 'Note non enregistrée',
      description:
        "La note n'a pas pu être enregistrée. Réessayez dans un instant.",
      color: 'error',
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <component
    :is="container"
    v-model:open="open"
    title="Ajouter une note"
    v-bind="containerProps"
  >
    <UButton
      icon="material-symbols-light:add-notes-outline-rounded"
      aria-label="Ajouter une note"
      variant="ghost"
    />

    <template #body>
      <UTextarea v-model="newNote" placeholder="Note" class="w-full" />
    </template>
    <template #footer>
      <div
        class="grid grid-cols-2 gap-4 w-full"
        :class="{ 'pb-[env(safe-area-inset-bottom)]': isMobile }"
      >
        <UButton variant="ghost" block @click="open = false">Annuler</UButton>
        <UButton :disabled="!newNote" block :loading @click="handleAddNote"
          >Confirmer</UButton
        >
      </div>
    </template>
  </component>
</template>
