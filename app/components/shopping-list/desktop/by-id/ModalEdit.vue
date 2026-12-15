<script setup lang="ts">
import type { IShoppingListItem } from '~/utils/types/shoppingList'

const open = defineModel<boolean>({ required: true })

const props = defineProps<{
  ingredient: IShoppingListItem
}>()

const { fetchShoppingListItem } = useShoppingListItemStore()
const toast = useToast()

const pending = ref(false)
// A line added by hand has no ingredient: its text can be changed
const isManual = computed(() => props.ingredient.ingredientId === null)
const form = ref<{
  name: string
  quantity: number | null
  unit: string | undefined
}>({
  name: getShoppingItemName(props.ingredient),
  quantity:
    props.ingredient.quantity === null
      ? null
      : Number(props.ingredient.quantity),
  unit: props.ingredient.unit ?? undefined,
})

const handleUpdateItem = async () => {
  pending.value = true

  try {
    await $fetch(
      `/api/shopping-list/${props.ingredient.shoppingListId}/item/${props.ingredient.id}`,
      {
        method: 'PUT',
        body: {
          quantity:
            form.value.quantity === null ? null : String(form.value.quantity),
          unit: form.value.unit ?? null,
          ...(isManual.value ? { name: form.value.name.trim() } : {}),
        },
      }
    )

    await fetchShoppingListItem(props.ingredient.shoppingListId)
    open.value = false
  } catch {
    toast.add({
      title: 'Modification non enregistrée',
      description: `« ${getShoppingItemName(props.ingredient)} » n'a pas pu être mis à jour. Réessayez dans un instant.`,
      color: 'error',
    })
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open">
    <template #title>{{
      isManual ? 'Modifier la ligne' : "Modifier l'ingrédient"
    }}</template>

    <template #body>
      <UInput
        v-if="isManual"
        v-model="form.name"
        class="w-full mb-4"
        placeholder="Texte de la ligne"
        aria-label="Texte de la ligne"
        maxlength="120"
      />
      <div class="grid md:grid-cols-[1fr_1fr] gap-4">
        <UInputNumber v-model="form.quantity" placeholder="Quantité" :min="1" />
        <USelect v-model="form.unit" placeholder="Unité" :items="UNITS" />
      </div>
    </template>

    <template #footer>
      <div class="flex gap-4 w-full">
        <UButton
          variant="outline"
          block
          @click="
            () => {
              open = false
            }
          "
          >Annuler</UButton
        >
        <UButton
          block
          :loading="pending"
          :disabled="isManual && !form.name.trim()"
          @click="handleUpdateItem"
          >Confirmer</UButton
        >
      </div>
    </template>
  </UModal>
</template>
