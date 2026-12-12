<script lang="ts" setup>
import type { TRecipeFormCreate } from '~/utils/types/recipes'

const form = defineModel<TRecipeFormCreate>('form', { required: true })

const emit = defineEmits<{
  submit: []
}>()

const { isMobile } = useDevice()

const handleSubmit = (): void => emit('submit')
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader :title="form.name ?? 'Nouvelle recette'">
      <UButton v-if="!isMobile" @click="handleSubmit">Terminer</UButton>
    </PageHeader>

    <RecipesFormCardDetails v-model:form="form" />
    <RecipesFormCardEditor v-model:form="form" />

    <UButton v-if="isMobile" block @click="handleSubmit">Terminer</UButton>
  </div>
</template>
