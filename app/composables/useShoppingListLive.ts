import type { RealtimeChannel } from '@supabase/supabase-js'
import type { IShoppingListItemRow } from '~/stores/useShoppingListItemStore'

/**
 * Keeps an open shopping list in step with the other members of the
 * household: their ticks, added and removed lines show up live, through
 * Supabase Realtime (RLS applies: only the household's lists are sent).
 *
 * `refresh` reloads the list: for lines that come with an ingredient (a
 * recipe added), and to catch up after the connection was lost.
 */
export default function useShoppingListLive(
  shoppingListId: MaybeRefOrGetter<number>,
  refresh: () => unknown
) {
  const supabase = useSupabaseClient()
  const { applyRemoteInsert, applyRemoteUpdate, applyRemoteDelete } =
    useShoppingListItemStore()

  let channel: RealtimeChannel | undefined
  // A first subscription needs no catch-up: the page just loaded the list
  let subscribedOnce = false
  let refreshTimer: ReturnType<typeof setTimeout> | undefined

  // Adding recipes inserts many lines at once: one reload for all of them
  const scheduleRefresh = () => {
    clearTimeout(refreshTimer)
    refreshTimer = setTimeout(() => refresh(), 400)
  }

  const stop = () => {
    clearTimeout(refreshTimer)
    if (channel) supabase.removeChannel(channel)
    channel = undefined
  }

  const start = () => {
    stop()
    const id = toValue(shoppingListId)
    if (!Number.isFinite(id)) return

    subscribedOnce = false
    const filter = `shopping_list_id=eq.${id}`

    channel = supabase
      .channel(`shopping-list-${id}`)
      .on<IShoppingListItemRow>(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'shopping_list_recipe',
          filter,
        },
        ({ new: row }) => {
          if (!applyRemoteInsert(row)) scheduleRefresh()
        }
      )
      .on<IShoppingListItemRow>(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'shopping_list_recipe',
          filter,
        },
        ({ new: row }) => applyRemoteUpdate(row)
      )
      // Deletes cannot be filtered: only the line id is sent
      .on<IShoppingListItemRow>(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'shopping_list_recipe' },
        ({ old }) => {
          if (old.id) applyRemoteDelete(old.id)
        }
      )
      .subscribe((status) => {
        if (status !== 'SUBSCRIBED') return
        // Back after a lost connection: changes may have been missed
        if (subscribedOnce) scheduleRefresh()
        subscribedOnce = true
      })
  }

  // A phone put away in a pocket drops the connection: catch up when the
  // page is shown again
  const onVisible = () => {
    if (document.visibilityState === 'visible') scheduleRefresh()
  }

  onMounted(() => {
    start()
    document.addEventListener('visibilitychange', onVisible)
  })

  watch(() => toValue(shoppingListId), start)

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onVisible)
    stop()
  })
}
