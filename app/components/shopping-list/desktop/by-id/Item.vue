<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { IShoppingListItem } from '~/utils/types/shoppingList'

const props = defineProps<{
  ingredient: IShoppingListItem
}>()

const { fetchShoppingListItem } = useShoppingListItemStore()
const toast = useToast()

const route = useRoute()

const open = ref(false)
const isCheck = ref(false)
const pending = ref(false)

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
      description: `« ${getShoppingItemName(props.ingredient)} » n'a pas pu être retiré de la liste. Réessayez dans un instant.`,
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
  <div class="p-4 flex gap-4 items-center">
    <UCheckbox v-model="isCheck" size="xl">
      <template #label>
        <div :class="{ 'line-through opacity-30': isCheck }">
          <span v-if="getShoppingItemQuantity(ingredient)" class="mr-1">{{
            getShoppingItemQuantity(ingredient)
          }}</span>
          <span class="font-semibold">{{
            getShoppingItemName(ingredient)
          }}</span>
        </div>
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
        class="ml-auto"
        icon="mdi:dots-vertical"
        variant="ghost"
        color="neutral"
      />
    </UDropdownMenu>
  </div>

  <LazyShoppingListDesktopByIdModalEdit
    v-model="open"
    :ingredient="ingredient"
  />
</template>
