<script setup lang="ts">
import * as z from 'zod'
import type { AuthFormField, FormSubmitEvent } from '@nuxt/ui'

definePageMeta({
  layout: 'empty',
})

const toast = useToast()
const { auth } = useSupabaseClient()

const loading = ref(false)
// Set when Supabase asks to confirm the address before the first login
const emailToConfirm = ref<string>()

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
    help: '8 caractères minimum.',
    autocomplete: 'new-password',
    size: 'xl',
    required: true,
  },
]

const schema = z.object({
  email: z
    .string({ required_error: 'Champ requis.' })
    .email('Adresse email invalide.'),
  password: z
    .string({ required_error: 'Champ requis.' })
    .min(8, '8 caractères minimum.'),
})

type Schema = z.output<typeof schema>

// Supabase Auth error codes the user can do something about
const signUpErrorMessage = (code?: string) => {
  switch (code) {
    case 'over_email_send_rate_limit':
      return "Trop d'inscriptions en ce moment, réessayez dans une heure."
    case 'email_address_invalid':
    case 'email_address_not_authorized':
      return "Impossible d'envoyer l'email de confirmation à cette adresse."
    case 'weak_password':
      return 'Mot de passe trop faible, choisissez-en un plus long.'
    case 'signup_disabled':
      return 'Les inscriptions sont fermées pour le moment.'
    default:
      return 'Impossible de créer le compte, réessayez plus tard.'
  }
}

const onSubmit = async (payload: FormSubmitEvent<Schema>) => {
  loading.value = true

  const { data, error } = await auth.signUp({
    ...payload.data,
    options: { emailRedirectTo: `${window.location.origin}/confirm` },
  })

  loading.value = false

  // With email confirmation on, an address already in use comes back
  // without error but with no identity
  const alreadyUsed =
    error?.code === 'user_already_exists' ||
    (data.user && data.user.identities?.length === 0)

  if (alreadyUsed) {
    toast.add({
      title: 'Compte existant',
      description: 'Un compte existe déjà avec cet email. Connectez-vous.',
      color: 'warning',
    })
    return
  }

  if (error) {
    toast.add({
      title: 'Échec',
      description: signUpErrorMessage(error.code),
      color: 'error',
    })
    return
  }

  if (data.session) {
    // Back to the page that asked for the login (a household join link)
    navigateTo(useSupabaseCookieRedirect().pluck() || '/home')
  } else {
    emailToConfirm.value = payload.data.email
  }
}
</script>

<template>
  <AuthShell
    v-if="emailToConfirm"
    title="Vérifiez vos emails"
    description="Il ne reste plus qu'à confirmer votre adresse."
  >
    <div class="flex gap-3 rounded-xl bg-elevated p-4">
      <UIcon
        name="material-symbols:mark-email-unread-outline-rounded"
        class="size-6 shrink-0 text-primary"
      />
      <p class="text-toned">
        Un lien de confirmation a été envoyé à
        <span class="font-medium text-highlighted">{{ emailToConfirm }}</span
        >. Ouvrez-le pour activer votre compte.
      </p>
    </div>

    <UButton
      to="/login"
      label="Retour à la connexion"
      icon="material-symbols:arrow-back-rounded"
      color="neutral"
      variant="outline"
      size="xl"
      block
    />
  </AuthShell>

  <AuthShell
    v-else
    title="Créer un compte"
    description="Gratuit, en quelques secondes."
  >
    <div class="space-y-6">
      <UAuthForm
        :schema
        :fields
        :submit="{
          label: loading ? 'Création…' : 'Créer mon compte',
          size: 'xl',
          loading,
        }"
        @submit="onSubmit"
      />

      <USeparator label="ou" />

      <AuthGoogleButton label="S'inscrire avec Google" />
    </div>

    <p class="text-center text-muted">
      Déjà un compte ?
      <ULink to="/login" class="font-medium text-primary">Se connecter</ULink>
    </p>
  </AuthShell>
</template>
