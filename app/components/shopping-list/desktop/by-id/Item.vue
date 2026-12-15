<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { IShoppingListItem } from '~/utils/types/shoppingList'

const props = defineProps<{
  ingredient: IShoppingListItem
}>()

// Ticked state lives in the list, which sorts and counts the lines
const checked = defineModel<boolean>('checked', { default: false })

const { fetchShoppingListItem } = useShoppingListItemStore()
const toast = useToast()

const route = useRoute()

const open = ref(false)
const pending = ref(false)

const name = computed(() => getShoppingItemName(props.ingredient))
const quantity = computed(() => getShoppingItemQuantity(props.ingredient))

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
      </template>
    </UCheckbox>

    <UDropdownMenu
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
      v-model="open"
      :ingredient="ingredient"
    />
  </li>
</template>
