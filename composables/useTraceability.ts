// @ts-nocheck
// composables/useTraceability.ts
// Equipment Usage Tracking & Impact Analysis

export const useTraceability = () => {
  const supabase = useSupabaseClient() as any
  const { currentUser } = useAuth()

  const usageHistory   = ref<any[]>([])
  const impactedItems  = ref<any[]>([])
  const loading        = ref(false)

  // ── Log equipment usage ──────────────────────
  async function logUsage(form: {
    equipment_id: string
    usage_type: 'production' | 'qc_test' | 'maintenance' | 'calibration' | 'other'
    reference_id?: string
    reference_type?: string
    date_used?: string
    operator?: string
    notes?: string
  }) {
    const { error } = await supabase.from('equipment_usage').insert({
      ...form,
      date_used:   form.date_used ?? new Date().toISOString().split('T')[0],
      operator:    form.operator ?? currentUser.value?.full_name ?? null,
      operator_id: currentUser.value?.id ?? null,
    })
    if (error) throw error
    await fetchUsageHistory(form.equipment_id)
  }

  // ── Fetch usage history for one equipment ────
  async function fetchUsageHistory(equipmentId: string) {
    loading.value = true
    const { data } = await supabase
      .from('equipment_usage')
      .select('*')
      .eq('equipment_id', equipmentId)
      .order('date_used', { ascending: false })
      .limit(50)
    usageHistory.value = (data ?? []) as any[]
    loading.value = false
  }

  // ── Impact analysis ──────────────────────────
  // Find all batches/tests that used equipment
  // between its last valid calibration and a failure date
  async function analyzeImpact(equipmentId: string) {
    loading.value = true
    impactedItems.value = []

    // Get calibration history
    const { data: calHistory } = await supabase
      .from('equipment_calibrations')
      .select('*')
      .eq('equipment_id', equipmentId)
      .order('calibration_date', { ascending: false })

    const cals = (calHistory ?? []) as any[]
    const latestFail = cals.find((c: any) => c.result === 'fail')

    if (!latestFail) {
      loading.value = false
      return // No failure, no impact
    }

    // Find last PASS before the failure
    const lastPass = cals.find((c: any) =>
      c.result === 'pass' &&
      c.calibration_date < latestFail.calibration_date
    )

    const fromDate = lastPass?.calibration_date ?? '2000-01-01'
    const toDate   = latestFail.calibration_date

    // Find all usage between last pass and failure
    const { data: usageData } = await supabase
      .from('equipment_usage')
      .select('*')
      .eq('equipment_id', equipmentId)
      .gte('date_used', fromDate)
      .lte('date_used', toDate)
      .order('date_used', { ascending: false })

    impactedItems.value = (usageData ?? []).map((u: any) => ({
      ...u,
      risk_period_from: fromDate,
      risk_period_to:   toDate,
      failure_date:     latestFail.calibration_date,
    }))

    loading.value = false
    return {
      failureDate:     latestFail.calibration_date,
      lastValidDate:   fromDate,
      impactedCount:   impactedItems.value.length,
      impactedRecords: impactedItems.value,
    }
  }

  // ── Usage type helpers ────────────────────────
  function usageTypeColor(type: string) {
    const m: Record<string, string> = {
      production:  'bg-blue-100 text-blue-700',
      qc_test:     'bg-purple-100 text-purple-700',
      maintenance: 'bg-amber-100 text-amber-700',
      calibration: 'bg-emerald-100 text-emerald-700',
      other:       'bg-slate-100 text-slate-600',
    }
    return m[type] ?? 'bg-slate-100 text-slate-600'
  }

  function usageTypeIcon(type: string) {
    const m: Record<string, string> = {
      production:  'package',
      qc_test:     'flask',
      maintenance: 'tool',
      calibration: 'check-circle',
      other:       'circle',
    }
    return m[type] ?? 'circle'
  }

  return {
    usageHistory, impactedItems, loading,
    logUsage, fetchUsageHistory, analyzeImpact,
    usageTypeColor, usageTypeIcon,
  }
}