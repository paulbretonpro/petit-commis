<script setup lang="ts">
import {
  formatHouseholdInviteCode,
  normalizeHouseholdInviteCode,
  readHouseholdInviteCode,
} from '~~/shared/utils/household-invite'

// "Rejoindre un foyer": scan the QR code, or type the code, then confirm.
const open = defineModel<boolean>('open', { default: false })

const manualCode = ref('')
const cameraError = ref<string | null>(null)
const checking = ref(false)
const codeError = ref<string | null>(null)
const preview = ref<IHouseholdInvitePreview | null>(null)
const code = ref('')

const reset = () => {
  manualCode.value = ''
  cameraError.value = null
  codeError.value = null
  preview.value = null
  code.value = ''
  lastScanned.value = null
}

watch(open, (value) => {
  if (!value) reset()
})

const checkCode = async (value: string) => {
  const normalized = normalizeHouseholdInviteCode(value)
  if (!normalized || checking.value) return

  checking.value = true
  codeError.value = null
  try {
    preview.value = await $fetch<IHouseholdInvitePreview>(
      `/api/households/invites/${normalized}`
    )
    code.value = normalized
  } catch (e) {
    codeError.value =
      (e as { statusMessage?: string })?.statusMessage ??
      'Code invalide ou expiré'
  } finally {
    checking.value = false
  }
}

// The camera keeps reading the same QR code: try each one once, so a wrong
// code does not burn the attempts allowed per hour
const lastScanned = ref<string | null>(null)

const onScan = (value: string) => {
  const scanned = readHouseholdInviteCode(value)
  if (scanned === lastScanned.value) return
  lastScanned.value = scanned
  checkCode(scanned)
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="preview ? 'Rejoindre ce foyer ?' : 'Rejoindre un foyer'"
    :description="
      preview ? undefined : 'Scanne le QR code du foyer, ou saisis son code.'
    "
  >
    <template #body>
      <HouseholdJoinConfirm
        v-if="preview"
        :code
        :preview
        @cancel="preview = null"
      />

      <div v-else class="flex flex-col gap-4">
        <LazyHouseholdQrScanner
          v-if="open && !cameraError && !checking"
          @code="onScan"
          @error="cameraError = $event"
        />
        <UAlert
          v-if="cameraError"
          color="neutral"
          variant="subtle"
          icon="material-symbols:no-photography-outline-rounded"
          :title="cameraError"
          description="Saisis le code affiché par l'autre membre du foyer."
        />

        <UForm
          :state="{ manualCode }"
          class="flex flex-col gap-2"
          @submit="checkCode(manualCode)"
        >
          <UFormField label="Ou saisis le code" :error="codeError ?? undefined">
            <div class="flex gap-2">
              <UInput
                v-model="manualCode"
                :placeholder="formatHouseholdInviteCode('K7MQ2P')"
                autocapitalize="characters"
                autocomplete="off"
                maxlength="8"
                class="flex-1 font-mono uppercase"
                size="lg"
              />
              <UButton
                type="submit"
                size="lg"
                :loading="checking"
                :disabled="!manualCode.trim()"
              >
                Valider
              </UButton>
            </div>
          </UFormField>
        </UForm>
      </div>
    </template>
  </UModal>
</template>
