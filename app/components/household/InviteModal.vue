<script setup lang="ts">
import { renderSVG } from 'uqr'
import {
  formatHouseholdInviteCode,
  HOUSEHOLD_NAME_MAX_LENGTH,
  householdJoinUrl,
} from '~~/shared/utils/household-invite'

// "Créer un foyer" (name it first) or "Inviter quelqu'un": shows the QR code
// and the code of the household, valid 48 hours.
const props = withDefaults(defineProps<{ askName?: boolean }>(), {
  askName: false,
})

const open = defineModel<boolean>('open', { default: false })

const toast = useToast()
const { household, renameHousehold } = useHousehold()

const step = ref<'name' | 'code'>('code')
const name = ref('')
const saving = ref(false)
const loading = ref(false)
const invite = ref<IHouseholdInvite | null>(null)

const loadInvite = async (fresh = false) => {
  loading.value = true
  try {
    const current = fresh
      ? null
      : await $fetch<IHouseholdInvite | null>('/api/households/invites')
    invite.value =
      current ??
      (await $fetch<IHouseholdInvite>('/api/households/invites', {
        method: 'POST',
      }))
  } catch {
    toast.add({
      title: 'Code non créé',
      description: 'Réessaie dans un instant.',
      color: 'error',
    })
  } finally {
    loading.value = false
  }
}

watch(open, (value) => {
  if (!value) return
  invite.value = null
  name.value =
    household.value?.name && household.value.name !== 'Mon foyer'
      ? household.value.name
      : ''
  step.value = props.askName ? 'name' : 'code'
  if (step.value === 'code') loadInvite()
})

const handleName = async () => {
  saving.value = true
  try {
    if (name.value.trim()) await renameHousehold(name.value.trim())
    step.value = 'code'
    await loadInvite()
  } catch {
    toast.add({
      title: 'Nom non enregistré',
      description: 'Réessaie dans un instant.',
      color: 'error',
    })
  } finally {
    saving.value = false
  }
}

const joinUrl = computed(() =>
  invite.value
    ? householdJoinUrl(useRequestURL().origin, invite.value.code)
    : ''
)

const qrSvg = computed(() =>
  joinUrl.value
    ? renderSVG(joinUrl.value, { border: 2, whiteColor: '#ffffff' })
    : ''
)

const displayCode = computed(() =>
  invite.value ? formatHouseholdInviteCode(invite.value.code) : ''
)

const expiresLabel = computed(() =>
  invite.value
    ? new Intl.DateTimeFormat('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(invite.value.expiresAt))
    : ''
)

const canShare = computed(
  () => import.meta.client && typeof navigator.share === 'function'
)

const handleCopy = async () => {
  await navigator.clipboard.writeText(displayCode.value)
  toast.add({ title: 'Code copié', color: 'success' })
}

const handleShare = async () => {
  try {
    await navigator.share({
      title: 'Rejoins mon foyer sur Petit commis',
      text: `Rejoins mon foyer « ${household.value?.name} » sur Petit commis avec le code ${displayCode.value}`,
      url: joinUrl.value,
    })
  } catch {
    // Share sheet closed
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="step === 'name' ? 'Créer un foyer' : 'Inviter dans le foyer'"
    :description="
      step === 'name'
        ? 'Donne un nom à ton foyer : tes recettes, ton planning et tes listes y sont déjà.'
        : 'Fais scanner ce QR code, ou donne le code.'
    "
  >
    <template #body>
      <UForm
        v-if="step === 'name'"
        :state="{ name }"
        class="flex flex-col gap-4"
        @submit="handleName"
      >
        <UFormField label="Nom du foyer">
          <UInput
            v-model="name"
            placeholder="Ex : La maison"
            :maxlength="HOUSEHOLD_NAME_MAX_LENGTH"
            class="w-full"
            size="lg"
            autofocus
          />
        </UFormField>
        <UButton type="submit" block size="lg" :loading="saving">
          Continuer
        </UButton>
      </UForm>

      <div v-else class="flex flex-col items-center gap-4">
        <div
          class="size-56 rounded-lg bg-white p-2 ring ring-default"
          :class="{ 'animate-pulse': loading }"
        >
          <!-- SVG built by uqr from our own URL -->
          <!-- eslint-disable vue/no-v-html -->
          <div
            v-if="qrSvg"
            class="size-full [&>svg]:size-full"
            v-html="qrSvg"
          />
          <!-- eslint-enable vue/no-v-html -->
        </div>

        <div class="text-center">
          <div
            class="font-mono text-3xl font-semibold tracking-widest"
            data-testid="household-invite-code"
          >
            {{ displayCode || '···-···' }}
          </div>
          <div v-if="invite" class="text-sm text-muted">
            Valable jusqu'à {{ expiresLabel }}
          </div>
        </div>

        <div class="grid w-full gap-3" :class="canShare ? 'grid-cols-2' : ''">
          <UButton
            variant="subtle"
            block
            icon="material-symbols:content-copy-outline-rounded"
            :disabled="!invite"
            @click="handleCopy"
          >
            Copier le code
          </UButton>
          <UButton
            v-if="canShare"
            variant="subtle"
            block
            icon="material-symbols:share-outline"
            :disabled="!invite"
            @click="handleShare"
          >
            Partager
          </UButton>
        </div>

        <UButton
          variant="link"
          color="neutral"
          size="sm"
          icon="material-symbols:refresh-rounded"
          :loading="loading"
          @click="loadInvite(true)"
        >
          Générer un nouveau code
        </UButton>
      </div>
    </template>
  </UModal>
</template>
