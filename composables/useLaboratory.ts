export const useLaboratory = () => {
  const supabase = useSupabaseClient() as any
  const tests = ref<any[]>([])
  const loading = ref(false)
  const stats = ref({ pending: 0, completedToday: 0, overdue: 0, passRate: '0%' })

  async function fetchTests() {
    loading.value = true
    const { data, error } = await supabase
      .from('lab_tests')
      .select('*, requester:requested_by(full_name)')
      .order('created_at', { ascending: false })
    if (!error) tests.value = data ?? []
    await fetchStats()
    loading.value = false
  }

  async function fetchStats() {
    const today = new Date().toISOString().split('T')[0]
    const [pending, completed, overdue, passed, total] = await Promise.all([
      supabase.from('lab_tests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('lab_tests').select('*', { count: 'exact', head: true }).eq('status', 'completed').gte('updated_at', today),
      supabase.from('lab_tests').select('*', { count: 'exact', head: true }).eq('status', 'overdue'),
      supabase.from('lab_tests').select('*', { count: 'exact', head: true }).eq('result', 'pass'),
      supabase.from('lab_tests').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
    ])
    const passRate = total.count ? Math.round(((passed.count ?? 0) / total.count) * 100) + '%' : '0%'
    stats.value = {
      pending: pending.count ?? 0,
      completedToday: completed.count ?? 0,
      overdue: overdue.count ?? 0,
      passRate,
    }
  }

  async function createTest(test: any) {
    const { error } = await supabase.from('lab_tests').insert(test)
    if (error) throw error
    await fetchTests()
  }

  async function updateTestStatus(id: string, status: string, result?: string) {
    const updates: any = { status }
    if (result !== undefined) updates.result = result
    const { error } = await supabase.from('lab_tests').update(updates).eq('id', id)
    if (error) throw error
    const idx = tests.value.findIndex((t: any) => t.id === id)
    if (idx !== -1) Object.assign(tests.value[idx], updates)
    await fetchStats()
  }

  return { tests, stats, loading, fetchTests, createTest, updateTestStatus }
}