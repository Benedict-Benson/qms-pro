import { defineStore } from 'pinia'
import type { NonConformance, Severity, NCStatus } from '~/types'

export const useNCStore = defineStore('non-conformance', () => {
  const supabase = useSupabaseClient()

  const items = ref<NonConformance[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Computed stats
  const openCount = computed(() => items.value.filter(i => i.status === 'open').length)
  const investigatingCount = computed(() => items.value.filter(i => i.status === 'investigating').length)
  const resolvedThisMonth = computed(() => {
    const start = new Date()
    start.setDate(1)
    return items.value.filter(i => i.status === 'resolved' && new Date(i.updated_at) >= start).length
  })
  const criticalCount = computed(() => items.value.filter(i => i.severity === 'high' && i.status !== 'resolved').length)

  async function fetchAll(facilityId?: string) {
    loading.value = true
    error.value = null
    try {
      let query = supabase
        .from('non_conformances')
        .select(`
          *,
          reported_by:users!non_conformances_reported_by_id_fkey(full_name),
          assigned_to:users!non_conformances_assigned_to_id_fkey(full_name),
          batch:batches!non_conformances_batch_id_fkey(batch_id)
        `)
        .order('created_at', { ascending: false })

      if (facilityId) query = query.eq('facility_id', facilityId)

      const { data, error: err } = await query
      if (err) throw err
      items.value = data as unknown as NonConformance[]
    } catch (e: any) {
      error.value = e.message
    } finally {
      loading.value = false
    }
  }

  async function create(payload: Partial<NonConformance>) {
    const { data, error: err } = await supabase
      .from('non_conformances')
      .insert(payload)
      .select()
      .single()
    if (err) throw err
    items.value.unshift(data as NonConformance)
    return data
  }

  async function updateStatus(id: string, status: NCStatus) {
    const { data, error: err } = await supabase
      .from('non_conformances')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (err) throw err
    const idx = items.value.findIndex(i => i.id === id)
    if (idx !== -1) items.value[idx] = { ...items.value[idx], status }
    return data
  }

  async function update(id: string, payload: Partial<NonConformance>) {
    const { data, error: err } = await supabase
      .from('non_conformances')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (err) throw err
    const idx = items.value.findIndex(i => i.id === id)
    if (idx !== -1) items.value[idx] = { ...items.value[idx], ...payload }
    return data
  }

  // Real-time subscription
  function subscribe() {
    return supabase
      .channel('non_conformances')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'non_conformances' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          items.value.unshift(payload.new as NonConformance)
        } else if (payload.eventType === 'UPDATE') {
          const idx = items.value.findIndex(i => i.id === payload.new.id)
          if (idx !== -1) items.value[idx] = payload.new as NonConformance
        } else if (payload.eventType === 'DELETE') {
          items.value = items.value.filter(i => i.id !== payload.old.id)
        }
      })
      .subscribe()
  }

  return {
    items, loading, error,
    openCount, investigatingCount, resolvedThisMonth, criticalCount,
    fetchAll, create, updateStatus, update, subscribe,
  }
})
