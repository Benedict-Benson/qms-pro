export const useNonConformance = () => {
  const supabase = useSupabaseClient() as any
  const issues = ref<any[]>([])
  const loading = ref(false)
  const stats = ref({ open: 0, investigating: 0, resolvedMonth: 0, critical: 0 })

  async function fetchIssues(filters: { search?: string; severity?: string; status?: string } = {}) {
    loading.value = true
    let query = supabase
      .from('non_conformances')
      .select('*, reporter:reported_by(full_name), assignee:assigned_to(full_name)')
      .order('created_at', { ascending: false })

    if (filters.severity) query = query.eq('severity', filters.severity)
    if (filters.status) query = query.eq('status', filters.status)

    const { data, error } = await query
    if (error) { loading.value = false; return }

    let results = (data ?? []) as any[]
    if (filters.search) {
      const s = filters.search.toLowerCase()
      results = results.filter((i: any) => i.id.toLowerCase().includes(s) || i.category.toLowerCase().includes(s))
    }
    issues.value = results
    await fetchStats()
    loading.value = false
  }

  async function fetchStats() {
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
    const [open, investigating, resolved, critical] = await Promise.all([
      supabase.from('non_conformances').select('*', { count: 'exact', head: true }).eq('status', 'open'),
      supabase.from('non_conformances').select('*', { count: 'exact', head: true }).eq('status', 'investigating'),
      supabase.from('non_conformances').select('*', { count: 'exact', head: true }).eq('status', 'resolved').gte('created_at', startOfMonth),
      supabase.from('non_conformances').select('*', { count: 'exact', head: true }).eq('severity', 'high').eq('status', 'open'),
    ])
    stats.value = {
      open: open.count ?? 0,
      investigating: investigating.count ?? 0,
      resolvedMonth: resolved.count ?? 0,
      critical: critical.count ?? 0,
    }
  }

  async function createIssue(issue: any) {
    const user = useSupabaseUser()
    // Validate batch_id exists before inserting
    if (issue.batch_id) {
      const { data: batch } = await supabase.from('batches').select('id').eq('id', issue.batch_id).maybeSingle()
      if (!batch) throw new Error(`Batch ID "${issue.batch_id}" does not exist. Please use a valid batch ID.`)
    }
    const { error } = await supabase.from('non_conformances').insert({
      ...issue,
      reported_by: user.value?.id,
    })
    if (error) throw error
    await fetchIssues()
  }

  async function updateStatus(id: string, status: string) {
    const updates: Record<string, any> = { status }
    const { error } = await supabase.from('non_conformances').update(updates).eq('id', id)
    if (error) throw error
    const idx = issues.value.findIndex((i: any) => i.id === id)
    if (idx !== -1) issues.value[idx].status = status
    await fetchStats()
  }

  return { issues, stats, loading, fetchIssues, createIssue, updateStatus }
}