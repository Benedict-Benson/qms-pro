// @ts-nocheck
// composables/useCAPA.ts
// CAPA Management - Corrective & Preventive Actions
// Extends equipment module with full CAPA lifecycle

export const useCAPA = () => {
  const supabase = useSupabaseClient() as any
  const { currentUser } = useAuth()

  const capas        = ref<any[]>([])
  const loading      = ref(false)
  const selectedCapa = ref<any>(null)
  const comments     = ref<any[]>([])

  const stats = computed(() => {
    const open       = capas.value.filter((c: any) => c.status === 'open').length
    const inProgress = capas.value.filter((c: any) => c.status === 'in_progress').length
    const pending    = capas.value.filter((c: any) => c.status === 'reviewed').length
    const critical   = capas.value.filter((c: any) => c.severity === 'critical' && c.status !== 'closed').length
    const overdue    = capas.value.filter((c: any) =>
      c.due_date && c.due_date < new Date().toISOString().split('T')[0] && c.status !== 'closed'
    ).length
    return { open, inProgress, pending, critical, overdue, total: capas.value.length }
  })

  // ── Fetch ────────────────────────────────────
  async function fetchCapas(filters: {
    status?: string
    severity?: string
    source_type?: string
    source_id?: string
  } = {}) {
    loading.value = true
    let q = supabase
      .from('capa')
      .select('*, assignee:assigned_to(full_name), approver:approved_by(full_name), creator:created_by(full_name)')
      .order('created_at', { ascending: false })

    if (filters.status)      q = q.eq('status', filters.status)
    if (filters.severity)    q = q.eq('severity', filters.severity)
    if (filters.source_type) q = q.eq('source_type', filters.source_type)
    if (filters.source_id)   q = q.eq('source_id', filters.source_id)

    const { data, error } = await q
    if (error) console.error('fetchCapas error:', error)
    capas.value = (data ?? []) as any[]
    loading.value = false
  }

  async function fetchCapasByEquipment(equipmentId: string) {
    const { data } = await supabase
      .from('capa')
      .select('*')
      .eq('source_type', 'equipment')
      .eq('source_id', equipmentId)
      .order('created_at', { ascending: false })
    return (data ?? []) as any[]
  }

  async function fetchComments(capaId: string) {
    const { data } = await supabase
      .from('capa_comments')
      .select('*')
      .eq('capa_id', capaId)
      .order('created_at', { ascending: true })
    comments.value = (data ?? []) as any[]
  }

  // ── Create ───────────────────────────────────
  async function createCapa(form: {
    title: string
    description?: string
    source_type: string
    source_id?: string
    severity: string
    root_cause?: string
    corrective_action?: string
    preventive_action?: string
    assigned_name?: string
    due_date?: string
  }) {
    const { data, error } = await supabase.from('capa').insert({
      ...form,
      status:     'open',
      created_by: currentUser.value?.id ?? null,
    }).select().single()
    if (error) throw error
    await fetchCapas()
    return data
  }

  // ── Auto-create on calibration failure ───────
  async function autoCreateFromCalibration(equipmentId: string, equipmentName: string, calibrationDate: string) {
    const { data, error } = await supabase.from('capa').insert({
      title:           `Calibration Failure - ${equipmentName}`,
      description:     `Auto-generated: calibration failed on ${calibrationDate} for equipment ${equipmentName} (ID: ${equipmentId}). Immediate investigation required.`,
      source_type:     'equipment',
      source_id:       equipmentId,
      severity:        'high',
      status:          'open',
      auto_triggered:  true,
      trigger_event:   'calibration_fail',
      created_by:      currentUser.value?.id ?? null,
    }).select().single()
    if (error) throw error
    return data
  }

  // ── Update ───────────────────────────────────
  async function updateCapa(id: string, updates: Record<string, any>) {
    const { error } = await supabase.from('capa').update({
      ...updates,
      updated_at: new Date().toISOString(),
    }).eq('id', id)
    if (error) throw error
    const idx = capas.value.findIndex((c: any) => c.id === id)
    if (idx !== -1) Object.assign(capas.value[idx], updates)
  }

  // ── Workflow actions ─────────────────────────
  async function submitForReview(id: string) {
    await updateCapa(id, { status: 'reviewed' })
  }

  async function approveCapa(id: string, notes?: string) {
    await updateCapa(id, {
      status:        'approved',
      approved_by:   currentUser.value?.id,
      approved_at:   new Date().toISOString(),
      approval_notes: notes ?? '',
    })
  }

  async function closeCapa(id: string, closureNotes: string) {
    await updateCapa(id, {
      status:        'closed',
      closed_by:     currentUser.value?.id,
      closed_at:     new Date().toISOString(),
      closure_notes: closureNotes,
    })
  }

  async function addComment(capaId: string, comment: string) {
    const { error } = await supabase.from('capa_comments').insert({
      capa_id:   capaId,
      user_id:   currentUser.value?.id ?? null,
      user_name: currentUser.value?.full_name ?? 'Unknown',
      comment,
    })
    if (error) throw error
    await fetchComments(capaId)
  }

  // ── Helpers ──────────────────────────────────
  function severityColor(s: string) {
    const m: Record<string, string> = {
      critical: 'bg-red-100 text-red-700 border-red-200',
      high:     'bg-orange-100 text-orange-700 border-orange-200',
      medium:   'bg-amber-100 text-amber-700 border-amber-200',
      low:      'bg-blue-100 text-blue-700 border-blue-200',
    }
    return m[s] ?? 'bg-slate-100 text-slate-600'
  }

  function statusColor(s: string) {
    const m: Record<string, string> = {
      open:        'bg-red-100 text-red-700',
      in_progress: 'bg-amber-100 text-amber-700',
      reviewed:    'bg-blue-100 text-blue-700',
      approved:    'bg-purple-100 text-purple-700',
      closed:      'bg-emerald-100 text-emerald-700',
    }
    return m[s] ?? 'bg-slate-100 text-slate-500'
  }

  function isOverdue(capa: any) {
    return capa.due_date &&
      capa.due_date < new Date().toISOString().split('T')[0] &&
      capa.status !== 'closed'
  }

  return {
    capas, loading, selectedCapa, comments, stats,
    fetchCapas, fetchCapasByEquipment, fetchComments,
    createCapa, autoCreateFromCalibration,
    updateCapa, submitForReview, approveCapa, closeCapa, addComment,
    severityColor, statusColor, isOverdue,
  }
}