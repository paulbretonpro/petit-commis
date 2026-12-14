<script setup lang="ts">
import * as z from 'zod'
import type { AuthFormField, FormSubmitEvent } from '@nuxt/ui'

definePageMeta({
  layout: 'empty',
})

const toast = useToast()
const { auth } = useSupabaseClient()

const loading = ref(false)

const fields: AuthFormField[] = [
  {
    name: 'email',
    type: 'email',
    label: 'Email',
    placeholder: 'jean.dupont@gmail.com',
    autocomplete: 'email',
    size: 'xl',
    required: true,
  },
  {
    name: 'password',
    label: 'Mot de passe',
    type: 'password',
    placeholder: '••••••••',
    autocomplete: 'current-password',
    size: 'xl',
    required: true,
  },
]

const schema = z.object({
  email: z
    .string({ required_error: 'Champ requis.' })
    .email('Adresse email invalide.'),
  password: z.string({ required_error: 'Champ requis.' }),
})

type Schema = z.output<typeof schema>

const onSubmit = async (payload: FormSubmitEvent<Schema>) => {
  loading.value = true

  const { error } = await auth.signInWithPassword({ ...payload.data })

  loading.value = false

  if (error) {
    toast.add({
      title: 'Échec',
      description: 'Votre email ou votre mot de passe est incorrect',
      color: 'error',
    })
  } else {
    // Back to the page that asked for the login (a household join link)
    navigateTo(useSupabaseCookieRedirect().pluck() || '/home')
  }
}
</script>

<template>
  <AuthShell
    title="Bon retour en cuisine"
    description="Connectez-vous pour retrouver vos recettes et votre planning."
  >
    <UAuthForm
      :schema
      :fields
      :submit="{
        label: loading ? 'Connexion…' : 'Se connecter',
        size: 'xl',
        loading,
      }"
      @submit="onSubmit"
    />

    <div class="space-y-4">
      <USeparator label="Nouveau sur Petit commis ?" />
      <UButton
        to="/signup"
        label="Créer un compte"
        icon="material-symbols:person-add-outline-rounded"
        color="neutral"
        variant="outline"
        size="xl"
        block
      />
    </div>
  </AuthShell>
</template>
