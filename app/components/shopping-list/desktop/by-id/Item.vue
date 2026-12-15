<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { IShoppingListItem } from '~/utils/types/shoppingList'

const props = defineProps<{
  ingredient: IShoppingListItem
}>()

// Ticked state lives in the list, which sorts and counts the lines
const checked = defineModel<boolean>('checked', { default: false })

const { fetchShoppingListItem, retryManualItem, discardManualItem } =
  useShoppingListItemStore()
const toast = useToast()

const route = useRoute()

const open = ref(false)
const pending = ref(false)

const name = computed(() => getShoppingItemName(props.ingredient))
const quantity = computed(() => getShoppingItemQuantity(props.ingredient))
const failed = computed(() => props.ingredient.status === 'failed')
const saving = computed(() => props.ingredient.status === 'pending')

const handleRetry = () => {
  if (props.ingredient.localKey) retryManualItem(props.ingredient.localKey)
}
const handleDiscard = () => {
  if (props.ingredient.localKey) discardManualItem(props.ingredient.localKey)
}

const handleDelete = async () => {
  pending.value = true

  try {
    await $fetch(
      `/api/shopping-list/${route.params.id}/item/${props.ingredient.id}`,
      {
        method: 'DELETE',
      }
    )

    await fetchShoppingListItem(props.ingredient.shoppingListId)
  } catch {
    toast.add({
      title: 'Suppression impossible',
      description: `« ${name.value} » n'a pas pu être retiré de la liste. Réessayez dans un instant.`,
      color: 'error',
    })
  } finally {
    pending.value = false
  }
}

const options = ref<DropdownMenuItem[]>([
  {
    label: 'Éditer',
    icon: 'material-symbols:edit-square-outline-rounded',
    onSelect: () => (open.value = true),
  },
  {
    label: 'Supprimer',
    color: 'error',
    icon: 'material-symbols:delete-outline-rounded',
    onSelect: handleDelete,
  },
])
</script>

<template>
  <li
    class="group flex items-center gap-1 ps-4 pe-2 transition-colors hover:bg-elevated/50"
    :class="{ 'opacity-50 pointer-events-none': pending }"
  >
    <UCheckbox
      v-model="checked"
      size="xl"
      icon="material-symbols:check-rounded"
      class="flex-1 min-w-0 py-3.5"
      :ui="{
        root: 'items-center',
        base: 'rounded-full',
        wrapper: 'flex-1 min-w-0 ms-3',
        label: 'flex items-center gap-3 cursor-pointer',
      }"
    >
      <template #label>
        <span
          class="flex-1 min-w-0 truncate transition-colors"
          :class="
            checked
              ? 'line-through decoration-2 decoration-primary/60 text-dimmed font-normal'
              : saving
                ? 'text-muted font-medium'
                : 'text-highlighted font-medium'
          "
        >
          {{ name }}
        </span>
        <span
          v-if="quantity"
          class="shrink-0 rounded-full px-2.5 py-0.5 text-sm tabular-nums transition-colors"
          :class="
            checked
              ? 'text-dimmed bg-transparent'
              : 'bg-primary/10 text-primary font-medium'
          "
        >
          {{ quantity }}
        </span>
        <span
          v-if="failed"
          class="shrink-0 text-xs font-medium text-error"
          role="status"
        >
          Non enregistrée
        </span>
      </template>
    </UCheckbox>

    <!-- Not saved: retry at the end of the line, or drop it -->
    <template v-if="failed">
      <UButton
        icon="material-symbols:refresh-rounded"
        color="error"
        variant="soft"
        size="sm"
        :aria-label="`Réessayer d'ajouter « ${name} »`"
        @click="handleRetry"
      />
      <UButton
        icon="material-symbols:close-rounded"
        variant="ghost"
        color="neutral"
        class="text-dimmed"
        :aria-label="`Retirer « ${name} »`"
        @click="handleDiscard"
      />
    </template>

    <!-- Saving: edit and delete need the line's id from the server -->
    <UButton
      v-else-if="saving"
      variant="ghost"
      color="neutral"
      class="text-dimmed"
      loading
      loading-icon="material-symbols:progress-activity"
      disabled
      :aria-label="`Enregistrement de « ${name} »…`"
    />

    <UDropdownMenu
      v-else
      :items="options"
      :content="{
        align: 'end',
        side: 'bottom',
        sideOffset: 8,
      }"
      :ui="{
        content: 'w-48',
      }"
    >
      <UButton
        icon="material-symbols:more-vert"
        variant="ghost"
        color="neutral"
        class="text-dimmed"
        :aria-label="`Actions pour « ${name} »`"
      />
    </UDropdownMenu>

    <LazyShoppingListDesktopByIdModalEdit
      v-if="!ingredient.status"
      v-model="open"
      :ingredient="ingredient"
    />
  </li>
</template>
