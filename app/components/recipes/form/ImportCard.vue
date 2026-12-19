<script setup lang="ts">
import { parseHelloFreshUrl } from '~~/shared/utils/recipe-import'
import type { TImportedRecipe } from '~/utils/types/recipes'

const props = defineProps<{
  /** Link to import as soon as the card shows (e.g. `?import=` in the URL) */
  initialUrl?: string
}>()

const emit = defineEmits<{
  imported: [recipe: TImportedRecipe]
}>()

const url = ref(props.initialUrl ?? '')
const loading = ref(false)
const error = ref<string | null>(null)
const importedName = ref<string | null>(null)

const runImport = async () => {
  if (loading.value) return

  if (!parseHelloFreshUrl(url.value)) {
    error.value =
      'Colle le lien d’une recette HelloFresh (https://www.hellofresh.fr/recipes/…)'
    return
  }

  error.value = null
  loading.value = true
  try {
    const recipe = await $fetch<TImportedRecipe>('/api/recipes/import', {
      method: 'POST',
      body: { url: url.value },
    })
    importedName.value = recipe.name
    emit('imported', recipe)
  } catch (e) {
    const message = e as {
      statusMessage?: string
      data?: { statusMessage?: string }
    }
    error.value =
      message.data?.statusMessage ??
      'Impossible d’importer cette recette, réessaie dans un instant.'
  } finally {
    loading.value = false
  }
}

const reset = () => {
  importedName.value = null
  url.value = ''
}

onMounted(() => {
  if (props.initialUrl) runImport()
})
</script>

<template>
  <UCard :ui="{ body: 'p-4 sm:p-4' }">
    <div v-if="importedName" class="flex items-center gap-3">
      <UIcon
        name="material-symbols:check-circle-rounded"
        class="size-6 shrink-0 text-success"
      />
      <p class="text-sm flex-1 min-w-0">
        <span class="font-medium">{{ importedName }}</span> est importée.
        Choisis une catégorie et vérifie la recette avant de la créer.
      </p>
      <UButton
        variant="ghost"
        color="neutral"
        size="sm"
        label="Autre lien"
        @click="reset"
      />
    </div>

    <div v-else class="flex flex-col gap-3">
      <div class="flex items-center gap-3">
        <UIcon
          name="material-symbols:link-rounded"
          class="size-6 shrink-0 text-primary"
        />
        <div>
          <p class="font-medium">Importer depuis HelloFresh</p>
          <p class="text-sm text-muted">
            Colle le lien d’une recette, le formulaire se remplit tout seul.
          </p>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row gap-2">
        <UInput
          v-model="url"
          type="url"
          inputmode="url"
          placeholder="https://www.hellofresh.fr/recipes/…"
          size="lg"
          class="flex-1"
          :color="error ? 'error' : undefined"
          :highlight="!!error"
          aria-label="Lien de la recette HelloFresh"
          @keydown.enter.prevent="runImport"
        />
        <UButton
          type="button"
          size="lg"
          icon="material-symbols:download-rounded"
          :loading
          class="justify-center"
          @click="runImport"
        >
          Importer
        </UButton>
      </div>

      <p v-if="error" class="text-sm text-error" role="alert">{{ error }}</p>
    </div>
  </UCard>
</template>
