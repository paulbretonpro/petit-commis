import { serverSupabaseClient } from '#supabase/server'
import useChangeCaseObject from '~~/app/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import {
  getSpaceHouseholdId,
  getUserHouseholds,
} from '~~/server/functions/household'
import { DEFAULT_HOUSEHOLD_SPACE } from '~~/shared/utils/household-space'
import { TableEnum } from '~~/shared/types/database-type'
import { RecipeFormCreateSchema } from '~~/app/utils/types/recipes'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  const user = await getUser(event)

  const body = await readValidatedBody(event, RecipeFormCreateSchema.parse)
  if (!body) {
    throw new Error('payload invalid')
  }

  // New recipes go to the household by default: it is the shared library
  const households = await getUserHouseholds(client)
  const householdId = getSpaceHouseholdId(
    households,
    body.space ?? DEFAULT_HOUSEHOLD_SPACE
  )

  // Création de la recette
  const {
    data: recipe,
    status,
    error,
  } = await client
    .from(TableEnum.RECIPES)
    .insert({
      category_id: body.category,
      content: body.content,
      description: body.description,
      name: body.name,
      nb_persons: body.nbPersons,
      owner_id: user.id,
      household_id: householdId,
      has_image: body.hasImage,
      meal_type: body.mealType ?? null,
    })
    .select('*')
    .single()

  if (error) {
    throw error
  }

  // Ajout des étapes
  if (body.steps.length) {
    const { error: errorSteps } = await client
      .from(TableEnum.STEPS_RECIPES)
      .insert(
        body.steps.map((step) => ({
          recipe_id: recipe.id,
          step: step.step,
        }))
      )

    if (errorSteps) {
      throw errorSteps
    }
  }

  // Ajout des ingrédients
  if (body.ingredients.length) {
    const { error: errorIngredients } = await client
      .from(TableEnum.INGREDIENTS_RECIPES)
      .insert(
        body.ingredients.map((ingredient) => ({
          recipe_id: recipe.id,
          ingredient_id: ingredient.ingredientId,
          quantity: String(ingredient.quantity),
          unit: ingredient.unit as
            | Database['public']['Enums']['IngredientUnit']
            | null
            | undefined,
        }))
      )

    if (errorIngredients) {
      throw errorIngredients
    }
  }

  return {
    status,
    data: useChangeCaseObject(recipe),
  }
})
