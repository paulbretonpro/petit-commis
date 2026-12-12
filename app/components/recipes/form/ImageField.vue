<script setup lang="ts">
const props = defineProps<{
  // Image déjà enregistrée pour la recette (mode édition)
  currentUrl?: string
}>()

const file = defineModel<File | null>('file', { required: true })
const removed = defineModel<boolean>('removed', { default: false })

const filePreviewUrl = ref<string>()

watch(
  file,
  (newFile) => {
    if (filePreviewUrl.value) URL.revokeObjectURL(filePreviewUrl.value)
    filePreviewUrl.value = newFile ? URL.createObjectURL(newFile) : undefined
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (filePreviewUrl.value) URL.revokeObjectURL(filePreviewUrl.value)
})

const displayedUrl = computed(
  () =>
    filePreviewUrl.value ??
    (!removed.value && props.currentUrl ? props.currentUrl : undefined)
)

const handleRemove = () => {
  file.value = null
  if (props.currentUrl) removed.value = true
}
</script>

<template>
  <div class="relative w-full aspect-[4/3]">
    <template v-if="displayedUrl">
      <img
        :src="displayedUrl"
        alt="Image de la recette"
        class="w-full h-full rounded-lg object-cover border border-gray-200 dark:border-neutral-800"
      />
      <UButton
        size="sm"
        color="neutral"
        variant="solid"
        icon="i-lucide-trash-2"
        aria-label="Retirer l'image"
        class="absolute top-2 right-2 rounded-full"
        @click="handleRemove"
      />
    </template>

    <UFileUpload
      v-else
      v-model="file"
      accept="image/*"
      icon="i-lucide-image-plus"
      label="Ajouter une photo"
      description="Glisse une image ou clique pour la choisir"
      class="w-full h-full"
    />
  </div>
</template>
