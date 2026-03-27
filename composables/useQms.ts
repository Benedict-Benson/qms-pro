// ============ SUPPLIERS ============
export const useSuppliers = () => {
  const supabase = useSupabaseClient() as any
  const suppliers = ref<any[]>([])
  const deliveries = ref<any[]>([])
  const loading = ref(false)
  const stats = ref({ active: 0, avgQuality: 0, rejectionRate: 0, auditsDue: 0 })

  async function fetchSuppliers() {
    loading.value = true
    const { data } = await supabase.from('suppliers').select('*').order('id')
    suppliers.value = (data ?? []) as any[]

    const active = suppliers.value.filter((s: any) => s.status !== 'suspended')
    const avgQ = active.reduce((a: number, s: any) => a + (s.quality_score ?? 0), 0) / (active.length || 1)
    const avgR = active.reduce((a: number, s: any) => a + (s.rejection_rate ?? 0), 0) / (active.length || 1)
    const dueSoon = new Date()
    dueSoon.setDate(dueSoon.getDate() + 30)

    stats.value = {
      active: active.length,
      avgQuality: Math.round(avgQ),
      rejectionRate: Math.round(avgR * 10) / 10,
      auditsDue: suppliers.value.filter((s: any) => s.next_audit_date && s.next_audit_date <= dueSoon.toISOString().split('T')[0]).length,
    }
    loading.value = false
  }

  async function fetchDeliveries() {
    const { data } = await supabase
      .from('deliveries')
      .select('*, supplier:supplier_id(name)')
      .order('received_date', { ascending: false })
      .limit(10)
    deliveries.value = (data ?? []) as any[]
  }

  async function createSupplier(supplier: any) {
    const { error } = await supabase.from('suppliers').insert(supplier)
    if (error) throw error
    await fetchSuppliers()
  }

  return { suppliers, deliveries, stats, loading, fetchSuppliers, fetchDeliveries, createSupplier }
}

// ============ AUDITS ============
export const useAudits = () => {
  const supabase = useSupabaseClient() as any
  const audits = ref<any[]>([])
  const findings = ref<any[]>([])
  const loading = ref(false)
  const stats = ref({ upcoming: 0, openFindings: 0, complianceRate: '0%', thisYear: 0 })

  async function fetchAudits() {
    loading.value = true
    const { data } = await supabase
      .from('audits')
      .select('*, auditor:lead_auditor(full_name)')
      .order('date', { ascending: true })
    audits.value = (data ?? []) as any[]

    const year = new Date().getFullYear().toString()
    const { count: findingsCount } = await supabase
      .from('audit_findings')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'open')

    stats.value = {
      upcoming: audits.value.filter((a: any) => ['scheduled', 'preparing'].includes(a.status)).length,
      openFindings: findingsCount ?? 0,
      complianceRate: '94%',
      thisYear: audits.value.filter((a: any) => a.date?.startsWith(year)).length,
    }
    loading.value = false
  }

  async function fetchFindings() {
    const { data } = await supabase
      .from('audit_findings')
      .select('*, audit:audit_id(title)')
      .order('created_at', { ascending: false })
    findings.value = (data ?? []) as any[]
  }

  async function createAudit(audit: any) {
    const user = useSupabaseUser()
    const { error } = await supabase.from('audits').insert({ ...audit, created_by: user.value?.id })
    if (error) throw error
    await fetchAudits()
  }

  return { audits, findings, stats, loading, fetchAudits, fetchFindings, createAudit }
}

// ============ DOCUMENTS ============
export const useDocuments = () => {
  const supabase = useSupabaseClient() as any
  const documents = ref<any[]>([])
  const loading = ref(false)
  const stats = ref({ total: 0, approved: 0, underReview: 0, reviewDue: 0 })

  async function fetchDocuments(filters: { search?: string; category?: string } = {}) {
    loading.value = true
    let query = supabase
      .from('documents')
      .select('*, owner:owner_id(full_name)')
      .order('created_at', { ascending: false })

    if (filters.category) query = query.eq('category', filters.category)

    const { data } = await query
    let results = (data ?? []) as any[]

    if (filters.search) {
      const s = filters.search.toLowerCase()
      results = results.filter((d: any) => d.title.toLowerCase().includes(s) || d.id.toLowerCase().includes(s))
    }

    documents.value = results

    const soon = new Date()
    soon.setDate(soon.getDate() + 90)

    stats.value = {
      total: results.length,
      approved: results.filter((d: any) => d.status === 'approved').length,
      underReview: results.filter((d: any) => d.status === 'under_review').length,
      reviewDue: results.filter((d: any) => d.next_review && d.next_review <= soon.toISOString().split('T')[0]).length,
    }
    loading.value = false
  }

  async function createDocument(doc: any) {
    const user = useSupabaseUser()
    const { error } = await supabase.from('documents').insert({ ...doc, owner_id: user.value?.id })
    if (error) throw error
    await fetchDocuments()
  }

  return { documents, stats, loading, fetchDocuments, createDocument }
}

// ============ CAPA ============
export const useCapa = () => {
  const supabase = useSupabaseClient() as any
  const issues = ref<any[]>([])
  const loading = ref(false)
  const stageCounts = ref<Record<string, number>>({})

  const stages = ['investigation', 'root_cause', 'corrective_action', 'verification', 'closed']

  async function fetchIssues() {
    loading.value = true
    const { data } = await supabase
      .from('capa_issues')
      .select('*, assignee:assigned_to(full_name, initials)')
      .order('created_at', { ascending: false })
    issues.value = (data ?? []) as any[]

    const counts: Record<string, number> = {}
    for (const stage of stages) {
      counts[stage] = issues.value.filter((i: any) => i.stage === stage).length
    }
    stageCounts.value = counts
    loading.value = false
  }

  function issuesByStage(stage: string) {
    return issues.value.filter((i: any) => i.stage === stage)
  }

  async function createIssue(issue: any) {
    const user = useSupabaseUser()
    const { error } = await supabase.from('capa_issues').insert({ ...issue, created_by: user.value?.id })
    if (error) throw error
    await fetchIssues()
  }

  async function moveStage(id: string, stage: string) {
    const updates: Record<string, any> = { stage }
    const { error } = await supabase.from('capa_issues').update(updates).eq('id', id)
    if (error) throw error
    const idx = issues.value.findIndex((i: any) => i.id === id)
    if (idx !== -1) issues.value[idx].stage = stage
    stageCounts.value = Object.fromEntries(stages.map(s => [s, issues.value.filter((i: any) => i.stage === s).length]))
  }

  return { issues, stageCounts, stages, loading, fetchIssues, issuesByStage, createIssue, moveStage }
}