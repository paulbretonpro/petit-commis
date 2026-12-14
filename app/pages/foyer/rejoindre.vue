<script setup lang="ts">
import { normalizeHouseholdInviteCode } from '~~/shared/utils/household-invite'

// Opened by the QR code of a household, with any phone camera. Signed out,
// the user logs in first and comes back here.
const route = useRoute()

const code = computed(() =>
  normalizeHouseholdInviteCode(String(route.query.code ?? ''))
)

const {
  data: preview,
  pending,
  error,
} = useFetch<IHouseholdInvitePreview>(
  () => `/api/households/invites/${code.value}`,
  { server: false, immediate: !!code.value }
)

const errorMessage = computed(() =>
  !code.value
    ? 'Ce lien ne contient pas de code'
    : (error.value?.statusMessage ?? 'Code invalide ou expiré')
)
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader title="Rejoindre un foyer" />

    <UCard class="mx-auto w-full md:w-1/2">
      <div v-if="code && pending" class="space-y-3">
        <USkeleton class="h-12 w-2/3" />
        <USkeleton class="h-16 w-full" />
      </div>

      <HouseholdJoinConfirm
        v-else-if="preview"
        :code
        :preview
        @cancel="navigateTo('/profile')"
      />

      <SharedEmptyState
        v-else
        error
        icon="material-symbols:link-off-rounded"
        :title="errorMessage"
        description="Demande un nouveau code à un membre du foyer, puis rejoins-le depuis tes préférences."
      />
      <div v-if="!preview && !(code && pending)" class="flex justify-center">
        <UButton to="/profile" variant="subtle"
          >Aller à mes préférences</UButton
        >
      </div>
    </UCard>
  </div>
</template>
