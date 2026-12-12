/**
 * Meal a recipe is meant for, stored in `recipes.meal_type`.
 * `null` means the recipe has no tag yet.
 */
export const RECIPE_MEAL_TYPES = ['lunch', 'dinner', 'both'] as const

export type TRecipeMealTag = (typeof RECIPE_MEAL_TYPES)[number]

export const RECIPE_MEAL_TYPE_OPTIONS: {
  label: string
  value: TRecipeMealTag
  icon: string
}[] = [
  { label: 'Midi', value: 'lunch', icon: 'mdi:weather-sunny' },
  { label: 'Soir', value: 'dinner', icon: 'mdi:weather-night' },
  { label: 'Les deux', value: 'both', icon: 'mdi:theme-light-dark' },
]

export const getRecipeMealTypeOption = (value?: TRecipeMealTag | null) =>
  RECIPE_MEAL_TYPE_OPTIONS.find((option) => option.value === value)
