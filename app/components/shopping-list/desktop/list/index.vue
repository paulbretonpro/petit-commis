<script setup lang="ts">
const { currentSpace } = useHouseholdSpace()

const { data, pending, error, refresh } = useFetch<
  { id: number; createdAt: string }[]
>('/api/shopping-list', {
  default: () => [],
  key: 'shopping-list',
  query: { space: currentSpace },
})
</script>

<template>
  <div
    class="flex flex-col max-w-96 mx-auto border border-gray-200 dark:border-neutral-800 rounded-lg divide-y divide-gray-200 dark:divide-neutral-800"
  >
    <ShoppingListDesktopListSkeleton v-if="pending" />

    <SharedEmptyState
      v-else-if="error"
      error
      icon="material-symbols:error-outline-rounded"
      title="Impossible de charger vos listes"
      description="Vérifiez votre connexion puis réessayez."
    >
      <UButton
        label="Réessayer"
        icon="material-symbols:refresh-rounded"
        @click="() => refresh()"
      />
    </SharedEmptyState>

    <template v-else-if="data.length">
      <NuxtLink
        v-for="(list, index) in data"
        :key="list.id"
        :to="`/shopping-list/${list.id}`"
        class="p-4 flex justify-between items-center"
      >
        <div class="flex flex-col gap-1">
          <div class="font-medium">Liste de courses {{ index + 1 }}</div>
          <div class="text-sm">
            {{ formatToDDMMYYYY(list.createdAt) }}
          </div>
        </div>
        <UButton
          variant="ghost"
          icon="material-symbols:arrow-forward-ios-rounded"
        />
      </NuxtLink>
    </template>

    <SharedEmptyState
      v-else
      icon="material-symbols:shopping-cart-outline-rounded"
      title="Aucune liste de courses"
      description="Depuis le planning, appuyez sur « Créer » puis sélectionnez les jours à inclure."
    >
      <UButton
        to="/planning"
        label="Aller au planning"
        icon="material-symbols:calendar-month-outline-rounded"
      />
    </SharedEmptyState>
  </div>
</template>
