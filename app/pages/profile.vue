<script lang="ts" setup>
const { logout } = useAppSettings()
const user = useSupabaseUser()
const { appVersion } = useRuntimeConfig().public
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader title="Mes préférences" root />

    <div class="mx-auto space-y-6 w-full md:w-1/2">
      <UUser :name="user?.email" :avatar="{ alt: user?.email }" size="xl" />
      <HouseholdSettingsCard />
      <ProfileInstallApp />

      <UCard>
        <div class="space-y-4">
          <div class="flex items-center gap-4 text-sm font-medium">
            <div>Thème :</div>
            <UColorModeSelect class="flex-1" />
          </div>

          <UButton
            block
            variant="ghost"
            color="error"
            icon="material-symbols:logout-rounded"
            class="mt-8"
            @click="logout"
            >Se déconnecter</UButton
          >
        </div>
      </UCard>

      <p class="text-center text-sm text-muted">Version {{ appVersion }}</p>
    </div>
  </div>
</template>
