import z from 'zod'

export const RECIPE_DEFAULT_NB_PERSONS = 2

/**
 * Payload accepted by `POST /api/recipes`.
 */
export const RecipeFormCreateSchema = z.object({
  category: z.number(),
  content: z.string().optional(),
  hasImage: z.boolean().default(false).optional(),
  description: z.string().optional().nullable(),
  ingredients: z
    .array(
      z.object({
        ingredientId: z.number(),
        quantity: z.number(),
        unit: z.string().optional().nullable(),
      })
    )
    .default([]),
  name: z.string().trim().min(1),
  nbPersons: z.number().min(1).max(100),
  steps: z
    .array(
      z.object({
        step: z.string(),
      })
    )
    .default([]),
})

/**
 * Payload accepted by `PUT /api/recipes/:id`.
 */
export const RecipeFormEditSchema = z.object({
  category: z.number(),
  content: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  name: z.string().trim().min(1),
  nbPersons: z.number().min(1).max(100),
})

/**
 * Client-side validation of the recipe form (create and edit).
 */
export const RecipeFormSchema = z.object({
  name: z
    .string({ required_error: 'Le nom de la recette est requis' })
    .trim()
    .min(1, 'Le nom de la recette est requis'),
  category: z.number({
    required_error: 'Choisis une catégorie',
    invalid_type_error: 'Choisis une catégorie',
  }),
  nbPersons: z
    .number({ invalid_type_error: 'Indique un nombre de personnes' })
    .int()
    .min(1, 'Au moins 1 personne')
    .max(100, '100 personnes maximum'),
  description: z.string().optional().nullable(),
  content: z.string().optional().nullable(),
})

export type TRecipeForm = {
  name: string | undefined
  category: number | undefined
  nbPersons: number
  description: string | undefined
  content: string | undefined
}

export type TRecipeFormValid = z.output<typeof RecipeFormSchema>
