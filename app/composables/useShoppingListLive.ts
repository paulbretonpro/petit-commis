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
        // Changes made before the channel was ready (between the page load
        // and the join, or while the connection was lost) are not sent:
        // reload once it listens
        if (status === 'SUBSCRIBED') scheduleRefresh()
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
