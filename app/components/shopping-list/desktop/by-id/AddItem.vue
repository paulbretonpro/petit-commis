<script setup lang="ts">
const route = useRoute()
const shoppingListId = computed(() => Number(route.params.id))

const { addManualItem } = useShoppingListItemStore()

const open = ref(false)
const name = ref('')
const input = useTemplateRef('input')

const start = async () => {
  open.value = true
  await nextTick()
  input.value?.inputRef?.focus()
}

const close = () => {
  open.value = false
  name.value = ''
}

// The line shows up at once and saves in the background: no waiting
// between two lines. A line that fails offers a retry at its end.
const handleAdd = () => {
  const text = name.value.trim()
  if (!text) return

  addManualItem(shoppingListId.value, text)
  // Stay open so several lines can be typed in a row
  name.value = ''
  input.value?.inputRef?.focus()
}

const handleBlur = () => {
  if (!name.value.trim()) close()
}
</script>

<template>
  <form
    v-if="open"
    class="ps-4 pe-2 py-2 flex gap-3 items-center"
    aria-label="Nouvelle ligne"
    @submit.prevent="handleAdd"
  >
    <span
      class="size-5 shrink-0 rounded-full border-2 border-dashed border-accented"
      aria-hidden="true"
    />
    <UInput
      ref="input"
      v-model="name"
      class="flex-1"
      variant="none"
      placeholder="Ex. : 6 œufs, papier toilette…"
      aria-label="Nouvelle ligne de la liste"
      maxlength="120"
      :ui="{ base: 'px-0' }"
      @keydown.esc="close"
      @blur="handleBlur"
    />
    <UButton
      type="submit"
      icon="material-symbols:check-rounded"
      aria-label="Ajouter la ligne"
      :disabled="!name.trim()"
    />
  </form>

  <UButton
    v-else
    color="primary"
    icon="material-symbols:add"
    variant="ghost"
    class="ps-3.5 py-3.5 rounded-none justify-start gap-3"
    block
    label="Ajouter une ligne"
    @click="start"
  />
</template>
