<script setup lang="ts">
import { HOUSEHOLD_INVITE_MESSAGES } from '~~/shared/utils/household-invite'

// Last step before joining: which household, who is in it, and what
// happens to the user's own recipes and planning.
const props = defineProps<{
  code: string
  preview: IHouseholdInvitePreview
}>()

const emit = defineEmits<{ cancel: [] }>()

const toast = useToast()
const { clearCache } = useRecipesStore()
const joining = ref(false)

const blockedMessage = computed(() =>
  props.preview.status === 'ok'
    ? null
    : HOUSEHOLD_INVITE_MESSAGES[props.preview.status]
)

const handleJoin = async () => {
  joining.value = true
  try {
    await $fetch('/api/households/join', {
      method: 'POST',
      body: { code: props.code },
    })
    clearCache()
    toast.add({
      title: 'Bienvenue dans le foyer',
      description: `Tu fais maintenant partie de « ${props.preview.householdName} »`,
      color: 'success',
    })
    // Everything changes: recipes, planning, lists
    reloadNuxtApp({ path: '/home' })
  } catch (e) {
    const message = (e as { statusMessage?: string })?.statusMessage
    toast.add({
      title: 'Impossible de rejoindre le foyer',
      description: message ?? 'Réessaie dans un instant.',
      color: 'error',
    })
    joining.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex items-center gap-3">
      <div
        class="flex items-center justify-center size-12 rounded-full bg-primary-50 text-primary dark:bg-primary-950"
      >
        <UIcon name="material-symbols:home-outline-rounded" class="size-6" />
      </div>
      <div class="min-w-0">
        <div class="font-semibold truncate">{{ preview.householdName }}</div>
        <div class="text-sm text-muted">
          {{ preview.memberCount }}
          {{ preview.memberCount === 1 ? 'membre' : 'membres' }}
        </div>
      </div>
    </div>

    <ul class="flex flex-wrap gap-2">
      <li v-for="member in preview.members" :key="member">
        <UBadge
          :label="member"
          color="neutral"
          variant="subtle"
          icon="material-symbols:person-outline-rounded"
        />
      </li>
    </ul>

    <UAlert
      v-if="blockedMessage"
      color="warning"
      variant="subtle"
      icon="material-symbols:info-outline-rounded"
      :title="blockedMessage"
    />
    <p v-else class="text-sm text-muted">
      Tes recettes, ton planning et tes listes de courses rejoignent ce foyer.
      Si un repas est déjà prévu au même créneau, celui du foyer est gardé.
    </p>

    <div class="grid gap-3" :class="blockedMessage ? '' : 'grid-cols-2'">
      <UButton
        variant="ghost"
        block
        :disabled="joining"
        @click="emit('cancel')"
      >
        Annuler
      </UButton>
      <UButton
        v-if="!blockedMessage"
        block
        :loading="joining"
        icon="material-symbols:group-add-outline-rounded"
        @click="handleJoin"
      >
        Rejoindre
      </UButton>
    </div>
  </div>
</template>
