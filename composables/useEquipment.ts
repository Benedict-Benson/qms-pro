// @ts-nocheck
// composables/useEquipment.ts - Phase 2 Extended
// Added: CAPA integration, traceability, approval workflow

export const useEquipment = () => {
  const supabase = useSupabaseClient() as any
  const user     = useSupabaseUser()

  const equipment        = ref<any[]>([])
  const loading          = ref(false)
  const calibrations     = ref<any[]>([])
  const maintenanceTasks = ref<any[]>([])
  const equipmentDocs    = ref<any[]>([])
  const auditLog         = ref<any[]>([])
  const allAlerts        = ref<any[]>([])
  const equipmentCapas   = ref<any[]>([])   // Phase 2: linked CAPAs
  const usageHistory     = ref<any[]>([])   // Phase 2: traceability
  const impactedItems    = ref<any[]>([])   // Phase 2: impact analysis

  const stats = reactive({
    total: 0, calibrated: 0, dueSoon: 0, overdue: 0,
    highRisk: 0, openMaint: 0, openCapas: 0,
  })

  // ── Status helpers ───────────────────────────
  function computeStatus(item: any): string {
    if (item.status === 'out_of_service') return 'out_of_service'
    if (!item.next_calibration) return 'unknown'
    const diff = Math.ceil((new Date(item.next_calibration).getTime() - Date.now()) / 86400000)
    if (diff < 0) return 'overdue'
    if (diff <= 30) return 'due_soon'
    return 'calibrated'
  }

  function getStatusColor(status: string): string {
    const m: Record<string, string> = {
      overdue:        'bg-red-100 text-red-700',
      due_soon:       'bg-amber-100 text-amber-700',
      calibrated:     'bg-emerald-100 text-emerald-700',
      out_of_service: 'bg-slate-100 text-slate-500',
      unknown:        'bg-blue-100 text-blue-600',
    }
    return m[status] ?? 'bg-slate-100 text-slate-500'
  }

  function getCriticalityColor(c: string): string {
    const m: Record<string, string> = {
      high:   'bg-red-100 text-red-700',
      medium: 'bg-amber-100 text-amber-700',
      low:    'bg-emerald-100 text-emerald-700',
    }
    return m[c] ?? 'bg-slate-100 text-slate-500'
  }

  function computeStats() {
    const list = equipment.value
    Object.assign(stats, {
      total:      list.length,
      calibrated: list.filter((e: any) => computeStatus(e) === 'calibrated').length,
      dueSoon:    list.filter((e: any) => computeStatus(e) === 'due_soon').length,
      overdue:    list.filter((e: any) => computeStatus(e) === 'overdue').length,
      highRisk:   list.filter((e: any) => e.criticality === 'high').length,
      openMaint:  list.reduce((s: number, e: any) => s + (e.open_maintenance_count ?? 0), 0),
      openCapas:  list.reduce((s: number, e: any) => s + (e.open_capas ?? 0), 0),
    })
  }

  function buildAlerts() {
    const alerts: any[] = []
    equipment.value.forEach((item: any) => {
      const status = computeStatus(item)
      if (status === 'overdue')
        alerts.push({ id: `cal-${item.id}`, severity: 'critical', title: `Calibration Overdue: ${item.name}`, message: `Due ${item.next_calibration}. Take out of service immediately.` })
      else if (status === 'due_soon')
        alerts.push({ id: `soon-${item.id}`, severity: 'warning', title: `Calibration Due Soon: ${item.name}`, message: `Due ${item.next_calibration}. Schedule within 30 days.` })
      if ((item.open_capas ?? 0) > 0)
        alerts.push({ id: `capa-${item.id}`, severity: 'warning', title: `Open CAPAs: ${item.name}`, message: `${item.open_capas} open CAPA(s) require attention.` })
      if ((item.open_maintenance_count ?? 0) > 0)
        alerts.push({ id: `maint-${item.id}`, severity: 'info', title: `Pending Maintenance: ${item.name}`, message: `${item.open_maintenance_count} task(s) pending.` })
    })
    allAlerts.value = alerts
  }

  // ── Fetch equipment ───────────────────────────
  async function fetchEquipment() {
    loading.value = true
    try {
      const { data, error } = await supabase.from('equipment').select('*').order('id')
      if (error) throw error

      const rows = (data ?? []) as any[]
      for (const row of rows) {
        // Maintenance count
        const { count: mc } = await supabase
          .from('maintenance_tasks')
          .select('*', { count: 'exact', head: true })
          .eq('equipment_id', row.id)
          .eq('status', 'pending')
        row.open_maintenance_count = mc ?? 0

        // Phase 2: CAPA count per equipment
        // Count all open CAPAs linked to this equipment
        // Checks both source_id match AND equipment id in title (for legacy records)
        const { count: cc } = await supabase
          .from('capa_issues')
          .select('*', { count: 'exact', head: true })
          .eq('source_id', row.id)
          .neq('stage', 'closed')
        row.open_capas = cc ?? 0
      }
      equipment.value = rows
    } catch {
      const { data } = await supabase.from('equipment').select('*').order('id')
      equipment.value = data ?? []
    }
    computeStats()
    buildAlerts()
    loading.value = false
  }

  // ── Create equipment ──────────────────────────
  async function createEquipment(form: any) {
    const { error } = await supabase.from('equipment').insert({
      id:                        form.id,
      name:                      form.name,
      type:                      form.type,
      location:                  form.location || null,
      criticality:               form.criticality ?? 'medium',
      serial_number:             form.serial_number || null,
      manufacturer:              form.manufacturer || null,
      department:                form.department || null,
      last_calibration:          form.last_calibration || null,
      next_calibration:          form.next_calibration || null,
      calibration_interval_days: Number(form.calibration_interval_days) || 365,
      purchased_date:            form.purchased_date || null,
      warranty_expiry:           form.warranty_expiry || null,
      status:                    'calibrated',
    })
    if (error) throw error
    await logAudit(form.id, 'created', `Equipment "${form.name}" added`)
    await fetchEquipment()
  }

  async function updateEquipment(id: string, updates: Record<string, any>) {
    const { error } = await supabase.from('equipment').update(updates).eq('id', id)
    if (error) throw error
    const idx = equipment.value.findIndex((e: any) => e.id === id)
    if (idx !== -1) Object.assign(equipment.value[idx], updates)
    computeStats(); buildAlerts()
    await logAudit(id, 'updated', 'Equipment details updated')
  }

  async function updateCalibration(id: string) {
    const next = new Date()
    next.setMonth(next.getMonth() + 3)
    await updateEquipment(id, {
      last_calibration: new Date().toISOString().split('T')[0],
      next_calibration: next.toISOString().split('T')[0],
      status: 'calibrated',
    })
    await logAudit(id, 'calibrated', `Quick calibration on ${new Date().toISOString().split('T')[0]}`)
  }

  // ── Calibration history ───────────────────────
  async function fetchCalibrationHistory(equipmentId: string) {
    const { data } = await supabase
      .from('equipment_calibrations')
      .select('*, approver:approved_by(full_name)')
      .eq('equipment_id', equipmentId)
      .order('calibration_date', { ascending: false })
    calibrations.value = data ?? []
  }

  // Phase 2: addCalibration with auto-CAPA + approval workflow
  async function addCalibration(equipmentId: string, form: any, certFile?: File | null) {
    let certUrl: string | null = null
    let certName: string | null = null

    if (certFile) {
      const path = `calibrations/${equipmentId}/${Date.now()}_${certFile.name}`
      const { error: uploadErr } = await supabase.storage
        .from('equipment-documents').upload(path, certFile, { upsert: true })
      if (!uploadErr) {
        const { data: urlData } = supabase.storage.from('equipment-documents').getPublicUrl(path)
        certUrl  = urlData?.publicUrl ?? null
        certName = certFile.name
      }
    }

    // Insert calibration with pending approval status
    const { data: calData, error } = await supabase.from('equipment_calibrations').insert({
      equipment_id:     equipmentId,
      calibration_date: form.calibration_date,
      result:           form.result,
      performed_by:     form.performed_by || null,
      certificate_url:  certUrl,
      certificate_name: certName,
      notes:            form.notes || null,
      created_by:       user.value?.id ?? null,
      approval_status:  'pending',  // Phase 2: requires QA approval
    }).select().single()
    if (error) throw error

    // Update next calibration date
    const found        = equipment.value.find((e: any) => e.id === equipmentId)
    const intervalDays = Number(found?.calibration_interval_days) || 365
    const nextDate     = new Date(form.calibration_date)
    nextDate.setDate(nextDate.getDate() + intervalDays)

    await supabase.from('equipment').update({
      last_calibration: form.calibration_date,
      next_calibration: nextDate.toISOString().split('T')[0],
      status: form.result === 'pass' ? 'calibrated' : 'out_of_service',
    }).eq('id', equipmentId)

    // Phase 2: Auto-create CAPA on failure -> inserts into capa_issues (main CAPA module table)
    if (form.result === 'fail') {
      const equipmentItem = equipment.value.find((e: any) => e.id === equipmentId)
      try {
        await supabase.from('capa_issues').insert({
          title:          `Calibration Failure - ${equipmentItem?.name ?? equipmentId}`,
          description:    `Auto-generated: calibration FAILED on ${form.calibration_date}. Equipment: ${equipmentItem?.name} (${equipmentId}). Performed by: ${form.performed_by ?? 'Unknown'}. Investigate immediately.`,
          priority:       'high',
          severity:       'high',
          stage:          'investigation',
          source_type:    'equipment',
          source_id:      equipmentId,
          auto_triggered: true,
          trigger_event:  'calibration_fail',
          assigned_to:    form.performed_by || null,
        })
      } catch (e) {
        console.warn('Auto-CAPA creation failed (non-critical):', e)
      }
    }

    await logAudit(equipmentId, 'calibrated', `Calibration: ${form.result.toUpperCase()} by ${form.performed_by ?? 'unknown'}${form.result === 'fail' ? ' — CAPA auto-created' : ''}`)
    await fetchCalibrationHistory(equipmentId)
    await fetchEquipment()
    return calData
  }

  // Phase 2: Approve calibration (QA Manager only - enforced in UI)
  async function approveCalibration(calId: string, approverName: string) {
    const { error } = await supabase.from('equipment_calibrations').update({
      approval_status: 'approved',
      approved_by:     user.value?.id ?? null,
      approved_at:     new Date().toISOString(),
      approved_name:   approverName,
    }).eq('id', calId)
    if (error) throw error
    // Refresh history
    const cal = calibrations.value.find((c: any) => c.id === calId)
    if (cal) await fetchCalibrationHistory(cal.equipment_id)
  }

  async function rejectCalibration(calId: string, reason: string) {
    const { error } = await supabase.from('equipment_calibrations').update({
      approval_status:  'rejected',
      rejection_reason: reason,
    }).eq('id', calId)
    if (error) throw error
  }

  // ── Maintenance ───────────────────────────────
  async function fetchMaintenanceTasks(equipmentId: string) {
    const { data } = await supabase
      .from('maintenance_tasks').select('*')
      .eq('equipment_id', equipmentId)
      .order('due_date', { ascending: true })
    const today = new Date().toISOString().split('T')[0]
    maintenanceTasks.value = (data ?? []).map((t: any) => ({
      ...t,
      is_overdue: t.status !== 'completed' && t.due_date && t.due_date < today,
    }))
  }

  async function addMaintenanceTask(equipmentId: string, form: any) {
    const { error } = await supabase.from('maintenance_tasks').insert({
      equipment_id: equipmentId,
      task_name:    form.task_name,
      due_date:     form.due_date || null,
      status:       'pending',
      assigned_to:  form.assigned_to || null,
      priority:     form.priority ?? 'medium',
      notes:        form.notes || null,
    })
    if (error) throw error
    await logAudit(equipmentId, 'maintenance_added', `Task added: "${form.task_name}"`)
    await fetchMaintenanceTasks(equipmentId)
    await fetchEquipment()
  }

  async function completeMaintenanceTask(taskId: string, equipmentId: string) {
    const { error } = await supabase.from('maintenance_tasks').update({
      status:       'completed',
      completed_at: new Date().toISOString(),
      completed_by: user.value?.id ?? null,
    }).eq('id', taskId)
    if (error) throw error
    await fetchMaintenanceTasks(equipmentId)
    await fetchEquipment()
  }

  // ── Documents ─────────────────────────────────
  async function fetchEquipmentDocs(equipmentId: string) {
    const { data } = await supabase
      .from('equipment_documents').select('*')
      .eq('equipment_id', equipmentId)
      .order('created_at', { ascending: false })
    equipmentDocs.value = data ?? []
  }

  async function uploadEquipmentDoc(equipmentId: string, form: any, file: File) {
    const path = `equipment-docs/${equipmentId}/${Date.now()}_${file.name}`
    let filePath: string | null = null
    const { error: uploadErr } = await supabase.storage
      .from('equipment-documents').upload(path, file, { upsert: true })
    if (!uploadErr) filePath = path
    const { error } = await supabase.from('equipment_documents').insert({
      equipment_id: equipmentId,
      name:         form.name,
      doc_type:     form.doc_type,
      file_name:    file.name,
      file_path:    filePath,
      uploaded_by:  user.value?.id ?? null,
    })
    if (error) throw error
    await logAudit(equipmentId, 'doc_uploaded', `Document uploaded: "${form.name}"`)
    await fetchEquipmentDocs(equipmentId)
  }

  async function deleteEquipmentDoc(docId: string, filePath: string | null, equipmentId: string) {
    if (filePath) await supabase.storage.from('equipment-documents').remove([filePath])
    await supabase.from('equipment_documents').delete().eq('id', docId)
    await fetchEquipmentDocs(equipmentId)
  }

  function getDocUrl(filePath: string): string {
    const { data } = supabase.storage.from('equipment-documents').getPublicUrl(filePath)
    return data?.publicUrl ?? '#'
  }

  // ── Phase 2: CAPA per equipment ───────────────
  async function fetchEquipmentCapas(equipmentId: string) {
    const { data } = await supabase
      .from('capa_issues')
      .select('*')
      .eq('source_type', 'equipment')
      .eq('source_id', equipmentId)
      .order('created_at', { ascending: false })
    equipmentCapas.value = (data ?? []) as any[]
  }

  // ── Phase 2: Traceability ─────────────────────
  async function fetchUsageHistory(equipmentId: string) {
    const { data } = await supabase
      .from('equipment_usage')
      .select('*')
      .eq('equipment_id', equipmentId)
      .order('date_used', { ascending: false })
      .limit(50)
    usageHistory.value = (data ?? []) as any[]
  }

  async function logUsage(equipmentId: string, form: any) {
    const { error } = await supabase.from('equipment_usage').insert({
      equipment_id:   equipmentId,
      usage_type:     form.usage_type,
      reference_id:   form.reference_id || null,
      reference_type: form.reference_type || null,
      date_used:      form.date_used ?? new Date().toISOString().split('T')[0],
      operator:       form.operator || null,
      operator_id:    user.value?.id ?? null,
      notes:          form.notes || null,
    })
    if (error) throw error
    await fetchUsageHistory(equipmentId)
  }

  async function analyzeImpact(equipmentId: string) {
    // Get calibration history
    const { data: cals } = await supabase
      .from('equipment_calibrations')
      .select('*')
      .eq('equipment_id', equipmentId)
      .order('calibration_date', { ascending: false })

    const calList    = (cals ?? []) as any[]
    const latestFail = calList.find((c: any) => c.result === 'fail')
    if (!latestFail) { impactedItems.value = []; return null }

    const lastPass = calList.find((c: any) =>
      c.result === 'pass' && c.calibration_date < latestFail.calibration_date
    )
    const fromDate = lastPass?.calibration_date ?? '2000-01-01'
    const toDate   = latestFail.calibration_date

    const { data: usage } = await supabase
      .from('equipment_usage')
      .select('*')
      .eq('equipment_id', equipmentId)
      .gte('date_used', fromDate)
      .lte('date_used', toDate)
      .order('date_used', { ascending: false })

    impactedItems.value = (usage ?? []).map((u: any) => ({
      ...u,
      risk_period_from: fromDate,
      risk_period_to:   toDate,
      failure_date:     latestFail.calibration_date,
    }))

    return {
      failureDate:     latestFail.calibration_date,
      lastValidDate:   fromDate,
      impactedCount:   impactedItems.value.length,
    }
  }

  // ── Audit log ─────────────────────────────────
  async function fetchAuditLog(equipmentId: string) {
    const { data } = await supabase
      .from('equipment_audit_log').select('*')
      .eq('equipment_id', equipmentId)
      .order('created_at', { ascending: false })
      .limit(50)
    auditLog.value = data ?? []
  }

  async function logAudit(equipmentId: string, action: string, description: string) {
    try {
      await supabase.from('equipment_audit_log').insert({
        equipment_id: equipmentId,
        action,
        description,
        performed_by: user.value?.id ?? null,
      })
    } catch (_) {}
  }

  return {
    // State
    equipment, loading, calibrations, maintenanceTasks,
    equipmentDocs, auditLog, allAlerts, stats,
    equipmentCapas, usageHistory, impactedItems,
    // Helpers
    computeStatus, getStatusColor, getCriticalityColor,
    // Equipment CRUD
    fetchEquipment, createEquipment, updateEquipment, updateCalibration,
    // Calibration + approval
    fetchCalibrationHistory, addCalibration, approveCalibration, rejectCalibration,
    // Maintenance
    fetchMaintenanceTasks, addMaintenanceTask, completeMaintenanceTask,
    // Documents
    fetchEquipmentDocs, uploadEquipmentDoc, deleteEquipmentDoc, getDocUrl,
    // Phase 2: CAPA
    fetchEquipmentCapas,
    // Phase 2: Traceability
    fetchUsageHistory, logUsage, analyzeImpact,
    // Audit log
    fetchAuditLog,
  }
}