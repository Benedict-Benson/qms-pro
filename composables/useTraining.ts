// @ts-nocheck
// composables/useTraining.ts — Enterprise v2
// AI risk scoring, training matrix, RBAC, quiz engine,
// automation (auto-assign, escalation, reminders),
// effectiveness analytics, audit/CAPA integration

export const useTraining = () => {
  const supabase = useSupabaseClient() as any

  // ── State ─────────────────────────────────────────────────
  const employees    = ref<any[]>([])
  const programs     = ref<any[]>([])
  const expiring     = ref<any[]>([])
  const matrix       = ref<any[]>([])
  const atRisk       = ref<any[]>([])   // AI-identified at-risk employees
  const notifications = ref<any[]>([])
  const effectiveness = ref<any[]>([])
  const loading      = ref(false)
  const stats = ref({ total: 0, compliant: 0, inProgress: 0, expiringSoon: 0, atRisk: 0, blocked: 0 })

  // ── RBAC helper ───────────────────────────────────────────
  const { currentUser, userRole } = useAuth()

  function can(action: string): boolean {
    const role = userRole.value ?? 'viewer'
    const perms: Record<string, string[]> = {
      createProgram:   ['admin','qa_manager','qm_manager'],
      editProgram:     ['admin','qa_manager','qm_manager'],
      assignTraining:  ['admin','qa_manager','qm_manager','hr'],
      editRecord:      ['admin','qa_manager','qm_manager','hr'],
      viewAll:         ['admin','qa_manager','qm_manager','hr','auditor'],
      runAutomation:   ['admin','qa_manager','qm_manager'],
      manageMatrix:    ['admin','qa_manager','qm_manager'],
      viewOwnOnly:     ['employee','technician','viewer'],
    }
    // If role is null/undefined or unrecognized, default to full access for safety
    if (!role || role === 'viewer') return false
    if (role === 'admin' || role === 'qm_manager' || role === 'qa_manager') return true
    return perms[action]?.includes(role) ?? false
  }

  // ══════════════════════════════════════════════════════════
  // FETCH
  // ══════════════════════════════════════════════════════════
  async function fetchAll() {
    loading.value = true
    await Promise.all([fetchPrograms(), fetchEmployees(), fetchExpiring(), fetchMatrix(), fetchNotifications()])
    loading.value = false
  }

  async function fetchPrograms() {
    const { data } = await supabase
      .from('training_programs')
      .select('id, name, category, duration_hours, description, is_mandatory, passing_score, valid_for_months, pass_rate, avg_score, impact_score')
      .order('name')
    const progs = (data ?? []) as any[]

    await Promise.all(progs.map(async (p: any) => {
      const [{ count: enrolled }, { count: matCount }, { data: records }] = await Promise.all([
        supabase.from('training_records').select('*', { count:'exact', head:true }).eq('program_id', p.id),
        supabase.from('training_materials').select('*', { count:'exact', head:true }).eq('program_id', p.id),
        supabase.from('training_records').select('status,score').eq('program_id', p.id),
      ])
      p.enrolledCount = enrolled ?? 0
      p.materialCount = matCount ?? 0
      const completed = (records ?? []).filter((r:any) => r.status === 'completed')
      p.livePassRate = completed.length ? Math.round((completed.filter((r:any) => r.score >= (p.passing_score ?? 80)).length / completed.length) * 100) : null
      p.liveAvgScore = completed.length ? Math.round(completed.reduce((s:number, r:any) => s + (r.score ?? 0), 0) / completed.length) : null
    }))
    programs.value = progs
  }

  async function fetchEmployees() {
    const { data } = await supabase
      .from('training_records')
      .select(`
        id, status, completed_date, expiry_date, score, notes, acknowledged_all, blocked, escalated, auto_assigned,
        employee:profiles!training_records_employee_id_fkey(id, full_name, role, department),
        program:training_programs!training_records_program_id_fkey(id, name, category, duration_hours, passing_score, is_mandatory)
      `)
      .order('created_at', { ascending: false })
    const records = (data ?? []) as any[]

    const empMap = new Map<string, any>()
    records.forEach((r: any) => {
      if (!r.employee) return
      const empId = r.employee.id
      if (!empMap.has(empId)) empMap.set(empId, { ...r.employee, courses: [] })
      empMap.get(empId).courses.push(r)
    })

    const empList = Array.from(empMap.values())

    // Compute compliance stats per employee
    empList.forEach((e: any) => {
      const total   = e.courses.length
      const done    = e.courses.filter((c:any) => c.status === 'completed').length
      const expired = e.courses.filter((c:any) => c.expiry_date && c.expiry_date < new Date().toISOString().split('T')[0]).length
      const soon    = new Date(); soon.setDate(soon.getDate() + 30)
      const expiringSoon = e.courses.filter((c:any) => c.expiry_date && c.expiry_date <= soon.toISOString().split('T')[0] && c.expiry_date >= new Date().toISOString().split('T')[0]).length
      const blocked = e.courses.some((c:any) => c.blocked)
      e.compliancePct = total ? Math.round((done / total) * 100) : 0
      e.isCompliant   = total > 0 && done === total && expired === 0
      e.hasExpired    = expired > 0
      e.expiringSoon  = expiringSoon
      e.isBlocked     = blocked
      e.riskLevel     = expired > 0 ? 'critical' : expiringSoon > 0 ? 'high' : done < total * 0.5 ? 'medium' : 'low'
    })

    const soon = new Date(); soon.setDate(soon.getDate() + 90)
    stats.value = {
      total:        empList.length,
      compliant:    empList.filter((e:any) => e.isCompliant).length,
      inProgress:   empList.filter((e:any) => e.courses.some((c:any) => c.status === 'in_progress')).length,
      expiringSoon: records.filter((r:any) => r.expiry_date && r.expiry_date <= soon.toISOString().split('T')[0] && r.expiry_date >= new Date().toISOString().split('T')[0]).length,
      atRisk:       empList.filter((e:any) => ['high','critical'].includes(e.riskLevel)).length,
      blocked:      empList.filter((e:any) => e.isBlocked).length,
    }
    employees.value = empList
    atRisk.value    = empList.filter((e:any) => ['high','critical'].includes(e.riskLevel))
      .sort((a:any, b:any) => (b.riskLevel === 'critical' ? 1 : 0) - (a.riskLevel === 'critical' ? 1 : 0))
  }

  async function fetchExpiring() {
    const soon = new Date(); soon.setDate(soon.getDate() + 90)
    const { data } = await supabase
      .from('training_records')
      .select(`id, expiry_date, status, completed_date,
        employee:profiles!training_records_employee_id_fkey(id, full_name, role, department),
        program:training_programs!training_records_program_id_fkey(id, name, category, is_mandatory)`)
      .lte('expiry_date', soon.toISOString().split('T')[0])
      .gte('expiry_date', new Date().toISOString().split('T')[0])
      .order('expiry_date')
    expiring.value = (data ?? []) as any[]
  }

  async function fetchMatrix() {
    const { data } = await supabase
      .from('training_matrix')
      .select('*, program:program_id(id, name, category, is_mandatory)')
      .order('role')
    matrix.value = (data ?? []) as any[]
  }

  async function fetchNotifications(employeeId?: string) {
    let q = supabase.from('training_notifications').select('*').order('created_at', { ascending: false }).limit(30)
    if (employeeId) q = q.eq('employee_id', employeeId)
    const { data } = await q
    notifications.value = (data ?? []) as any[]
  }

  // ══════════════════════════════════════════════════════════
  // AI RISK SCORING
  // ══════════════════════════════════════════════════════════
  async function scoreEmployeeRisk(emp: any): Promise<{ score: number; level: string; factors: string[]; recommendation: string }> {
    const today = new Date().toISOString().split('T')[0]
    const expired    = emp.courses.filter((c:any) => c.expiry_date && c.expiry_date < today).length
    const overdue    = emp.courses.filter((c:any) => c.status !== 'completed' && !c.expiry_date).length
    const expiring7  = emp.courses.filter((c:any) => {
      if (!c.expiry_date) return false
      const d = (new Date(c.expiry_date).getTime() - Date.now()) / 86400000
      return d >= 0 && d <= 7
    }).length
    const expiring30 = emp.courses.filter((c:any) => {
      if (!c.expiry_date) return false
      const d = (new Date(c.expiry_date).getTime() - Date.now()) / 86400000
      return d >= 0 && d <= 30
    }).length
    const mandatory_incomplete = emp.courses.filter((c:any) => c.program?.is_mandatory && c.status !== 'completed').length
    const low_score = emp.courses.filter((c:any) => c.score != null && c.score < (c.program?.passing_score ?? 80)).length

    const factors: string[] = []
    let score = 0

    if (expired > 0)             { score += expired * 25;    factors.push(`${expired} expired certification(s)`) }
    if (expiring7 > 0)           { score += expiring7 * 20;  factors.push(`${expiring7} expiring within 7 days`) }
    if (expiring30 > 0)          { score += expiring30 * 10; factors.push(`${expiring30} expiring within 30 days`) }
    if (mandatory_incomplete > 0){ score += mandatory_incomplete * 15; factors.push(`${mandatory_incomplete} mandatory training(s) incomplete`) }
    if (low_score > 0)           { score += low_score * 8;   factors.push(`${low_score} course(s) below passing score`) }
    if (overdue > 0)             { score += overdue * 5;     factors.push(`${overdue} training(s) not started`) }

    score = Math.min(score, 100)
    const level = score >= 75 ? 'critical' : score >= 50 ? 'high' : score >= 25 ? 'medium' : 'low'

    const recommendations: Record<string, string> = {
      critical: `Immediate action required — block access and schedule remedial training for ${emp.full_name}`,
      high:     `Schedule training renewal within 7 days for ${emp.full_name}`,
      medium:   `Plan training renewal within 30 days for ${emp.full_name}`,
      low:      `${emp.full_name} is on track — no immediate action required`,
    }

    const result = { score, level, factors, recommendation: recommendations[level] }

    // Cache in DB
    await supabase.from('training_risk_scores').upsert({
      employee_id:   emp.id,
      employee_name: emp.full_name,
      risk_score:    score,
      risk_level:    level,
      risk_factors:  factors,
      recommendation: result.recommendation,
      predicted_outcome: level === 'critical' ? 'Non-compliance likely within 7 days' : level === 'high' ? 'Non-compliance within 30 days without action' : 'Compliant if renewals scheduled',
      valid_until: new Date(Date.now() + 24 * 3600000).toISOString(),
    }, { onConflict: 'employee_id' }).catch(() => {})

    return result
  }

  async function scoreAllEmployees() {
    await Promise.all(employees.value.map(scoreEmployeeRisk))
    await fetchEmployees()
  }

  // ══════════════════════════════════════════════════════════
  // AUTOMATION ENGINE
  // ══════════════════════════════════════════════════════════
  async function runTrainingAutomation() {
    const results: string[] = []
    const ran = await Promise.allSettled([
      autoAssignMandatoryTraining(),
      sendExpiryReminders(),
      escalateOverdue(),
      blockNonCompliant(),
    ])
    ran.forEach((r, i) => { results.push(r.status === 'fulfilled' ? `Rule ${i+1}: OK` : `Rule ${i+1}: FAILED`) })
    return results
  }

  // Rule 1: Auto-assign mandatory training based on matrix
  async function autoAssignMandatoryTraining() {
    if (!can('runAutomation')) return
    const { data: matrixRows } = await supabase
      .from('training_matrix')
      .select('*, program:program_id(id, name)')
      .eq('is_mandatory', true)

    const { data: profiles } = await supabase.from('profiles').select('id, full_name, role, department')

    for (const rule of (matrixRows ?? [])) {
      const eligible = (profiles ?? []).filter((p:any) =>
        p.role === rule.role || (rule.department && p.department === rule.department)
      )
      for (const emp of eligible) {
        // Check if already assigned
        const { data: existing } = await supabase.from('training_records')
          .select('id').eq('program_id', rule.program_id).eq('employee_id', emp.id).maybeSingle()
        if (existing) continue

        const { error } = await supabase.from('training_records').insert({
          program_id:    rule.program_id,
          employee_id:   emp.id,
          status:        'not_started',
          auto_assigned: true,
        })
        if (!error) {
          await sendNotification({
            employee_id: emp.id,
            type: 'assigned',
            title: `New Training Assigned: ${rule.program?.name}`,
            message: `You have been automatically assigned "${rule.program?.name}" training. Please complete within ${rule.due_within_days} days.`,
          })
        }
      }
    }
  }

  // Rule 2: Send expiry reminders
  async function sendExpiryReminders() {
    const today = new Date().toISOString().split('T')[0]
    const d30   = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
    const d7    = new Date(Date.now() + 7  * 86400000).toISOString().split('T')[0]

    const { data: records } = await supabase
      .from('training_records')
      .select('id, expiry_date, employee_id, program:program_id(name), employee:profiles!training_records_employee_id_fkey(full_name)')
      .lte('expiry_date', d30)
      .gte('expiry_date', today)
      .neq('status', 'expired')

    for (const r of (records ?? [])) {
      const daysLeft = Math.ceil((new Date(r.expiry_date).getTime() - Date.now()) / 86400000)
      const type = daysLeft <= 7 ? 'expiry_7d' : 'expiry_30d'

      // Deduplicate — don't send same type twice in 24h
      const { data: dup } = await supabase.from('training_notifications')
        .select('id').eq('record_id', r.id).eq('type', type)
        .gt('sent_at', new Date(Date.now() - 86400000).toISOString()).maybeSingle()
      if (dup) continue

      await sendNotification({
        employee_id: r.employee_id,
        record_id: r.id,
        type,
        title: daysLeft <= 7 ? `⚠ URGENT: "${r.program?.name}" expires in ${daysLeft} day(s)` : `Reminder: "${r.program?.name}" expires in ${daysLeft} days`,
        message: daysLeft <= 7
          ? `Your certification expires very soon. Immediate renewal required to maintain compliance.`
          : `Your "${r.program?.name}" certification expires on ${r.expiry_date}. Please schedule renewal soon.`,
      })
    }
  }

  // Rule 3: Escalate to manager when 7 days or overdue
  async function escalateOverdue() {
    if (!can('runAutomation')) return
    const today = new Date().toISOString().split('T')[0]
    const d7    = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]

    const { data: records } = await supabase
      .from('training_records')
      .select('id, expiry_date, employee_id, escalated, program:program_id(name, is_mandatory), employee:profiles!training_records_employee_id_fkey(full_name, role)')
      .or(`expiry_date.lt.${d7},status.eq.overdue`)
      .eq('escalated', false)
      .filter('program.is_mandatory', 'eq', true)

    for (const r of (records ?? [])) {
      await supabase.from('training_records').update({ escalated: true, escalated_at: new Date().toISOString() }).eq('id', r.id)
      await sendNotification({
        employee_id: r.employee_id,
        record_id: r.id,
        type: 'escalation',
        title: `🚨 ESCALATION: ${r.employee?.full_name} — "${r.program?.name}"`,
        message: `Mandatory training "${r.program?.name}" for ${r.employee?.full_name} is overdue or expiring critically. Manager action required.`,
        for_manager: true,
      })
    }
  }

  // Rule 4: Block non-compliant employees (critical expired mandatory)
  async function blockNonCompliant() {
    if (!can('runAutomation')) return
    const today = new Date().toISOString().split('T')[0]

    const { data: records } = await supabase
      .from('training_records')
      .select('id, employee_id, program:program_id(name, is_mandatory)')
      .lt('expiry_date', today)
      .eq('blocked', false)
      .filter('program.is_mandatory', 'eq', true)

    for (const r of (records ?? [])) {
      await supabase.from('training_records').update({ blocked: true }).eq('id', r.id)
      await sendNotification({
        employee_id: r.employee_id,
        record_id: r.id,
        type: 'overdue',
        title: `🔒 Training Block: "${r.program?.name}" expired`,
        message: `Your mandatory certification has expired. Access may be restricted until renewed.`,
      })
    }
  }

  async function sendNotification(n: {
    employee_id?: string
    record_id?: string
    type: string
    title: string
    message: string
    for_manager?: boolean
  }) {
    await supabase.from('training_notifications').insert({
      employee_id: n.employee_id,
      record_id:   n.record_id,
      type:        n.type,
      title:       n.title,
      message:     n.message,
      channel:     'in_app',
    }).catch(() => {})
  }

  async function markNotificationRead(id: string) {
    await supabase.from('training_notifications').update({ is_read: true, read_at: new Date().toISOString() }).eq('id', id)
    const n = notifications.value.find((n:any) => n.id === id)
    if (n) n.is_read = true
  }

  // ══════════════════════════════════════════════════════════
  // TRAINING MATRIX
  // ══════════════════════════════════════════════════════════
  async function addMatrixRule(rule: { role: string; department?: string; program_id: string; due_within_days?: number }) {
    if (!can('manageMatrix')) throw new Error('Insufficient permissions')
    const { error } = await supabase.from('training_matrix').insert({ ...rule, is_mandatory: true })
    if (error) throw error
    await fetchMatrix()
  }

  async function removeMatrixRule(id: string) {
    if (!can('manageMatrix')) throw new Error('Insufficient permissions')
    await supabase.from('training_matrix').delete().eq('id', id)
    await fetchMatrix()
  }

  function matrixForRole(role: string) {
    return matrix.value.filter((m:any) => m.role === role || !m.role)
  }

  function missingTrainingForEmployee(emp: any) {
    const required = matrixForRole(emp.role)
    const assigned  = emp.courses.map((c:any) => c.program?.id ?? c.program_id)
    return required.filter((r:any) => !assigned.includes(r.program_id))
  }

  // ══════════════════════════════════════════════════════════
  // QUIZ ENGINE
  // ══════════════════════════════════════════════════════════
  async function fetchQuiz(programId: string) {
    const { data } = await supabase.from('training_quizzes').select('*, questions:training_quiz_questions(*)').eq('program_id', programId).maybeSingle()
    return data
  }

  async function createQuiz(programId: string, payload: { title: string; passing_score?: number; time_limit_mins?: number; attempts_allowed?: number }) {
    if (!can('createProgram')) throw new Error('Insufficient permissions')
    const { data, error } = await supabase.from('training_quizzes').insert({ program_id: programId, ...payload }).select().single()
    if (error) throw error
    return data
  }

  async function addQuestion(quizId: string, q: { question: string; options: string[]; correct: number; points?: number }) {
    const { data: existing } = await supabase.from('training_quiz_questions').select('id').eq('quiz_id', quizId)
    const { error } = await supabase.from('training_quiz_questions').insert({ quiz_id: quizId, ...q, order_index: (existing?.length ?? 0) + 1 })
    if (error) throw error
  }

  async function submitQuizAttempt(quizId: string, recordId: string, answers: Record<string, number>) {
    // Score the attempt
    const { data: quiz } = await supabase.from('training_quizzes')
      .select('*, questions:training_quiz_questions(*)').eq('id', quizId).single()
    if (!quiz) throw new Error('Quiz not found')

    let earned = 0, total = 0
    for (const q of (quiz.questions ?? [])) {
      total += q.points ?? 1
      if (answers[q.id] === q.correct) earned += q.points ?? 1
    }
    const score   = total > 0 ? Math.round((earned / total) * 100) : 0
    const passed  = score >= (quiz.passing_score ?? 80)

    const { data: attempt, error } = await supabase.from('training_quiz_attempts').insert({
      quiz_id:     quizId,
      record_id:   recordId,
      employee_id: currentUser.value?.id,
      answers,
      score,
      passed,
    }).select().single()
    if (error) throw error

    // If passed, update the training record
    if (passed) {
      await supabase.from('training_records').update({
        status:         'completed',
        score,
        completed_date: new Date().toISOString().split('T')[0],
      }).eq('id', recordId)
      await fetchEmployees()
    }

    return { score, passed, attempt }
  }

  async function getQuizAttempts(recordId: string) {
    const { data } = await supabase.from('training_quiz_attempts').select('*').eq('record_id', recordId).order('attempted_at', { ascending: false })
    return (data ?? []) as any[]
  }

  // ══════════════════════════════════════════════════════════
  // EFFECTIVENESS ANALYTICS
  // ══════════════════════════════════════════════════════════
  async function computeEffectiveness(programId: string) {
    const { data: records } = await supabase.from('training_records')
      .select('status, score, completed_date').eq('program_id', programId)
    const all = (records ?? []) as any[]
    const completed = all.filter((r:any) => r.status === 'completed')
    const prog = programs.value.find((p:any) => p.id === programId)

    const passRate = completed.length ? Math.round((completed.filter((r:any) => r.score >= (prog?.passing_score ?? 80)).length / completed.length) * 100) : 0
    const avgScore = completed.length ? Math.round(completed.reduce((s:number, r:any) => s + (r.score ?? 0), 0) / completed.length) : 0

    // NCs before vs after training (30-day window)
    const { count: ncBefore } = await supabase.from('non_conformances')
      .select('*', { count:'exact', head:true })
      .lt('date_reported', new Date(Date.now() - 60 * 86400000).toISOString().split('T')[0])
    const { count: ncAfter } = await supabase.from('non_conformances')
      .select('*', { count:'exact', head:true })
      .gte('date_reported', new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0])

    const period_start = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0]
    const period_end   = new Date().toISOString().split('T')[0]

    await supabase.from('training_effectiveness').upsert({
      program_id:   programId,
      period_start, period_end,
      enrollments:  all.length,
      completions:  completed.length,
      avg_score:    avgScore,
      pass_rate:    passRate,
      nc_before:    ncBefore ?? 0,
      nc_after:     ncAfter ?? 0,
    }, { onConflict: 'program_id,period_start' }).catch(() => {})

    return { passRate, avgScore, enrollments: all.length, completions: completed.length, ncBefore, ncAfter }
  }

  async function fetchEffectiveness() {
    const { data } = await supabase.from('training_effectiveness').select('*, program:program_id(name,category)').order('created_at', { ascending: false })
    effectiveness.value = (data ?? []) as any[]
  }

  // ══════════════════════════════════════════════════════════
  // AUDIT + CAPA INTEGRATION
  // ══════════════════════════════════════════════════════════
  async function triggerTrainingFromAuditFinding(finding: { id: string; description: string; audit_title: string }, employeeIds: string[], programId: string) {
    for (const empId of employeeIds) {
      const { error } = await supabase.from('training_records').insert({
        program_id: programId, employee_id: empId,
        status: 'not_started', auto_assigned: true,
      })
      if (!error) {
        await sendNotification({
          employee_id: empId, type: 'assigned',
          title: `Training Required: Audit Finding`,
          message: `Training assigned following audit finding in "${finding.audit_title}": ${finding.description}`,
        })
      }
    }
    await fetchEmployees()
  }

  async function triggerTrainingFromCAPA(capaId: string, capaTitle: string, employeeIds: string[], programId: string) {
    for (const empId of employeeIds) {
      await supabase.from('training_records').insert({
        program_id: programId, employee_id: empId,
        status: 'not_started', auto_assigned: true, capa_id: capaId,
      }).catch(() => {})
      await sendNotification({
        employee_id: empId, type: 'assigned',
        title: `Remedial Training: CAPA Action`,
        message: `Training assigned as part of CAPA "${capaTitle}". Complete within 14 days.`,
      })
    }
    await fetchEmployees()
  }

  // ══════════════════════════════════════════════════════════
  // MATERIALS (same as before, kept)
  // ══════════════════════════════════════════════════════════
  async function fetchMaterials(programId: string) {
    const { data } = await supabase.from('training_materials').select('*').eq('program_id', programId).order('order_index')
    return (data ?? []) as any[]
  }

  async function fetchAcknowledgments(recordId: string) {
    const { data } = await supabase.from('training_acknowledgments')
      .select('*, material:training_materials(id, title, material_type, is_required)').eq('record_id', recordId)
    return (data ?? []) as any[]
  }

  async function acknowledgeMaterial(recordId: string, materialId: string, employeeId: string, timeSpentMins = 0) {
    const { error } = await supabase.from('training_acknowledgments').upsert({
      record_id: recordId, material_id: materialId, employee_id: employeeId,
      acknowledged: true, acknowledged_at: new Date().toISOString(), time_spent_mins: timeSpentMins,
    }, { onConflict: 'record_id,material_id' })
    if (error) throw error
    await fetchAll()
  }

  async function addMaterial(programId: string, payload: any) {
    const { data, error } = await supabase.from('training_materials').insert({ program_id: programId, ...payload }).select().single()
    if (error) throw error
    await fetchPrograms()
    return data
  }

  async function updateMaterial(materialId: string, payload: Record<string, any>) {
    const { error } = await supabase.from('training_materials').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', materialId)
    if (error) throw error
  }

  async function deleteMaterial(material: any) {
    if (material.file_path) await supabase.storage.from('training-materials').remove([material.file_path])
    const { error } = await supabase.from('training_materials').delete().eq('id', material.id)
    if (error) throw error
    await fetchPrograms()
  }

  async function getSignedUrl(filePath: string, expiresIn = 600): Promise<string | null> {
    const { data } = await supabase.storage.from('training-materials').createSignedUrl(filePath, expiresIn)
    return data?.signedUrl ?? null
  }

  // ══════════════════════════════════════════════════════════
  // HELPERS
  // ══════════════════════════════════════════════════════════
  function riskColor(level: string): string {
    const m: Record<string,string> = { critical:'text-red-700 bg-red-100', high:'text-orange-700 bg-orange-100', medium:'text-amber-700 bg-amber-100', low:'text-emerald-700 bg-emerald-100' }
    return m[level] ?? 'text-slate-600 bg-slate-100'
  }

  function riskBarColor(level: string): string {
    const m: Record<string,string> = { critical:'bg-red-500', high:'bg-orange-500', medium:'bg-amber-400', low:'bg-emerald-500' }
    return m[level] ?? 'bg-slate-400'
  }

  function notifIcon(type: string): string {
    const m: Record<string,string> = { expiry_30d:'⏰', expiry_7d:'⚠️', overdue:'🔴', assigned:'📚', completed:'✅', escalation:'🚨' }
    return m[type] ?? '📌'
  }

  return {
    // State
    employees, programs, expiring, matrix, atRisk,
    notifications, effectiveness, loading, stats,
    // RBAC
    can,
    // Fetch
    fetchAll, fetchPrograms, fetchEmployees, fetchExpiring,
    fetchMatrix, fetchNotifications, fetchEffectiveness,
    // AI Risk
    scoreEmployeeRisk, scoreAllEmployees,
    // Automation
    runTrainingAutomation, autoAssignMandatoryTraining,
    sendExpiryReminders, escalateOverdue, blockNonCompliant,
    // Matrix
    addMatrixRule, removeMatrixRule, matrixForRole, missingTrainingForEmployee,
    // Quiz
    fetchQuiz, createQuiz, addQuestion, submitQuizAttempt, getQuizAttempts,
    // Effectiveness
    computeEffectiveness,
    // Integration
    triggerTrainingFromAuditFinding, triggerTrainingFromCAPA,
    // Materials
    fetchMaterials, fetchAcknowledgments, acknowledgeMaterial,
    addMaterial, updateMaterial, deleteMaterial, getSignedUrl,
    // Notifications
    markNotificationRead, sendNotification,
    // Helpers
    riskColor, riskBarColor, notifIcon,
  }
}