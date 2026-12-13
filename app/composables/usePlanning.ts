import type { DateValue } from '@internationalized/date'
import type { Ref } from 'vue'
import type { THouseholdSpace } from '~~/shared/utils/household-space'

export default function () {
  const toast = useToast()

  const loading = ref(true)
  const btnLoading = ref(false)

  const selectDay = ref({
    date: today(),
    type: undefined,
  }) as Ref<{ date: DateValue; type: number | undefined }>

  const handleAddRecipeToPlanning = async (
    recipeId: number,
    close: () => void,
    space?: THouseholdSpace
  ) => {
    btnLoading.value = true

    try {
      await $fetch('/api/planning', {
        method: 'POST',
        body: {
          date: selectDay.value.date?.toString(),
          recipeId: recipeId,
          type: selectDay.value.type,
          space,
        },
      })

      toast.add({
        title: 'Succès',
        description: 'Recette ajoutée au planning',
        color: 'success',
      })

      close()
    } catch {
      toast.add({
        title: 'Recette non ajoutée',
        description:
          "La recette n'a pas pu être ajoutée au planning. Réessayez dans un instant.",
        color: 'error',
      })
    } finally {
      btnLoading.value = false
    }
  }

  const handleReset = () => {
    selectDay.value.date = today()
    selectDay.value.type = undefined
  }

  const handleNextMonth = () => {
    selectDay.value.date = (selectDay.value.date ?? today()).add({ months: 1 })
  }

  const handlePrevMonth = () => {
    selectDay.value.date = (selectDay.value.date ?? today()).subtract({
      months: 1,
    })
  }

  return {
    btnLoading,
    handleAddRecipeToPlanning,
    handleNextMonth,
    handlePrevMonth,
    handleReset,
    loading,
    selectDay,
  }
}
