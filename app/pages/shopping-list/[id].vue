<script setup lang="ts">
const route = useRoute()

const { fetchShoppingListItem } = useShoppingListItemStore()
const { items } = storeToRefs(useShoppingListItemStore())

const pending = ref(true)
const error = ref(false)

const load = async () => {
  pending.value = true
  error.value = false

  try {
    await fetchShoppingListItem(Number(route.params.id as string))
  } catch {
    error.value = true
  } finally {
    pending.value = false
  }
}

onMounted(load)
</script>

<template>
  <LazyShoppingListDesktopById
    :ingredients="items"
    :pending
    :error
    @retry="load"
  />
</template>
