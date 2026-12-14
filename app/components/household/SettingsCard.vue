<script setup lang="ts">
// "Mon foyer" in the settings: create or join a household when alone,
// invite someone when the household is shared.
const { household, isShared, fetchHousehold } = useHousehold()

onMounted(fetchHousehold)

const inviteOpen = ref(false)
const askName = ref(false)
const joinOpen = ref(false)
const renameOpen = ref(false)
const leaveOpen = ref(false)

const openInvite = (withName: boolean) => {
  askName.value = withName
  inviteOpen.value = true
}

// The name may have changed in the modal
watch(inviteOpen, (value) => {
  if (!value) fetchHousehold()
})
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2 font-semibold">
        <UIcon name="material-symbols:home-outline-rounded" class="size-5" />
        Mon foyer
      </div>
    </template>

    <div v-if="!household" class="space-y-3">
      <USkeleton class="h-4 w-3/4" />
      <USkeleton class="h-10 w-full" />
    </div>

    <div v-else-if="isShared" class="flex flex-col gap-4">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="font-medium truncate">{{ household.name }}</div>
          <div class="text-sm text-muted">
            {{ household.memberCount }} membres partagent les recettes, le
            planning et les listes de courses.
          </div>
        </div>
        <UButton
          icon="material-symbols:ink-pen"
          variant="ghost"
          color="neutral"
          aria-label="Renommer le foyer"
          @click="renameOpen = true"
        />
      </div>

      <ul class="divide-y divide-default rounded-lg ring ring-default">
        <li
          v-for="member in household.members"
          :key="member.email"
          class="flex items-center gap-3 px-3 py-2"
        >
          <UAvatar :alt="member.email" size="sm" />
          <span class="flex-1 truncate text-sm">{{ member.email }}</span>
          <UBadge v-if="member.isMe" label="Toi" variant="subtle" size="sm" />
        </li>
      </ul>

      <UButton
        block
        variant="subtle"
        icon="material-symbols:qr-code-2"
        @click="openInvite(false)"
      >
        Inviter quelqu'un
      </UButton>
      <UButton
        block
        variant="ghost"
        color="error"
        icon="material-symbols:logout-rounded"
        @click="leaveOpen = true"
      >
        Quitter le foyer
      </UButton>
    </div>

    <div v-else class="flex flex-col gap-4">
      <p class="text-sm text-muted">
        Tu cuisines seul pour l'instant. Crée un foyer pour partager tes
        recettes, ton planning et tes listes de courses, ou rejoins celui de
        quelqu'un.
      </p>
      <div class="grid gap-3 sm:grid-cols-2">
        <UButton
          block
          icon="material-symbols:add-home-outline-rounded"
          @click="openInvite(true)"
        >
          Créer un foyer
        </UButton>
        <UButton
          block
          variant="subtle"
          icon="material-symbols:qr-code-scanner-rounded"
          @click="joinOpen = true"
        >
          Rejoindre un foyer
        </UButton>
      </div>
    </div>

    <HouseholdInviteModal v-model:open="inviteOpen" :ask-name="askName" />
    <HouseholdJoinModal v-model:open="joinOpen" />
    <HouseholdRenameModal v-model:open="renameOpen" />
    <HouseholdLeaveModal v-model:open="leaveOpen" />
  </UCard>
</template>
