export const useProduction = () => {
  const supabase = useSupabaseClient() as any

  const batches = ref<any[]>([])
  const loading = ref(false)
  const error = ref('')
  const stats = ref({ active: 0, completedToday: 0, onHold: 0, yieldRate: '94.2%' })

  async function fetchBatches(filters: { search?: string; product?: string; status?: string } = {}) {
    loading.value = true
    let query = supabase.from('batches').select('*').order('start_time', { ascending: false })
    if (filters.product) query = query.eq('product', filters.product)
    if (filters.status) query = query.eq('status', filters.status)

    const { data, error: err } = await query
    if (err) { error.value = err.message; loading.value = false; return }

    let results = (data ?? []) as any[]
    if (filters.search) {
      const s = filters.search.toLowerCase()
      results = results.filter((b: any) => b.id.toLowerCase().includes(s) || b.product.toLowerCase().includes(s))
    }
    batches.value = results
    await fetchStats()
    loading.value = false
  }

  async function fetchStats() {
    const [a, c, h] = await Promise.all([
      supabase.from('batches').select('*', { count: 'exact', head: true }).eq('status', 'in_progress'),
      supabase.from('batches').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
      supabase.from('batches').select('*', { count: 'exact', head: true }).eq('status', 'on_hold'),
    ])
    stats.value = { active: a.count ?? 0, completedToday: c.count ?? 0, onHold: h.count ?? 0, yieldRate: '94.2%' }
  }

  async function createBatch(batch: any) {
    const { error: err } = await supabase.from('batches').insert({ ...batch, start_time: new Date().toISOString() })
    if (err) throw err
    await fetchBatches()
  }

  async function updateBatch(id: string, updates: Record<string, any>) {
    const { error: err } = await supabase.from('batches').update(updates).eq('id', id)
    if (err) throw err
    const idx = batches.value.findIndex((b: any) => b.id === id)
    if (idx !== -1) Object.assign(batches.value[idx], updates)
    await fetchStats()
  }

  return { batches, stats, loading, error, fetchBatches, createBatch, updateBatch }
}