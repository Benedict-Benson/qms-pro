// @ts-nocheck
// composables/useAutomation.ts
// Automation engine — runs rules, creates notifications,
// auto-creates NCs/CAPAs, escalates overdue items

export const useAutomation = () => {
  const supabase = useSupabaseClient() as any
  const { currentUser } = useAuth()

  const notifications = ref<any[]>([])
  const unreadCount   = ref(0)
  const running       = ref(false)

  // ── Run all active automation rules ──────────────────────
  async function runAutomation() {
    if (running.value) return
    running.value = true
    try {
      const { data: rules } = await supabase
        .from('automation_rules')
        .select('*')
        .eq('is_active', true)

      for (const rule of (rules ?? [])) {
        try {
          await executeRule(rule)
        } catch (e) {
          console.warn(`Rule "${rule.name}" failed:`, e)
        }
      }
    } finally {
      running.value = false
    }
  }

  async function executeRule(rule: any) {
    switch (rule.trigger_type) {

      // ── CAPA overdue → escalate ─────────────────────────
      case 'capa_overdue': {
        const daysOverdue = rule.trigger_config?.days_overdue ?? 3
        const cutoff = new Date()
        cutoff.setDate(cutoff.getDate() - daysOverdue)
        const { data: capas } = await supabase
          .from('capa_issues')
          .select('id, title, priority, assigned_to, due_date')
          .lt('due_date', cutoff.toISOString().split('T')[0])
          .neq('stage', 'closed')
          .eq('escalated', false)

        for (const capa of (capas ?? [])) {
          // Escalate in DB
          await supabase.from('capa_issues').update({
            escalated: true, escalation_date: new Date().toISOString().split('T')[0]
          }).eq('id', capa.id)

          // Create notification
          await createNotification({
            role_target: rule.action_config?.notify_role ?? 'qa_manager',
            title: 'CAPA Escalated — Overdue',
            message: `"${capa.title}" is ${daysOverdue}+ days overdue. Immediate action required.`,
            type: 'critical',
            module: 'capa',
            entity_id: capa.id,
            entity_type: 'capa',
            link: '/capa',
          })

          await logAutomation(rule, 'capa', capa.id, 'escalated CAPA', { capa_title: capa.title })
        }
        break
      }

      // ── Equipment calibration overdue → notify ──────────
      case 'cal_overdue': {
        const today = new Date().toISOString().split('T')[0]
        const { data: equipment } = await supabase
          .from('equipment')
          .select('id, name, next_calibration, criticality')
          .lt('next_calibration', today)
          .neq('status', 'out_of_service')

        for (const eq of (equipment ?? [])) {
          await createNotification({
            role_target: rule.action_config?.notify_role ?? 'technician',
            title: `Equipment Overdue: ${eq.name}`,
            message: `Calibration was due ${eq.next_calibration}. Equipment should not be used until recalibrated.`,
            type: eq.criticality === 'high' ? 'critical' : 'warning',
            module: 'equipment',
            entity_id: eq.id,
            entity_type: 'equipment',
            link: '/equipment',
          })
          await logAutomation(rule, 'equipment', eq.id, 'notified overdue calibration', { equipment_name: eq.name })
        }
        break
      }

      // ── Lab test fail → auto-create NC ──────────────────
      case 'lab_test_fail': {
        const { data: tests } = await supabase
          .from('lab_tests')
          .select('id, batch_id, test_type, result, created_at')
          .eq('result', 'fail')
          .eq('status', 'completed')
          .is('nc_auto_created', null)  // not yet processed

        for (const test of (tests ?? [])) {
          const ncId = `NC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`
          const { error: ncError } = await supabase.from('non_conformances').insert({
            id:           ncId,
            category:     'Laboratory',
            severity:     rule.action_config?.severity ?? 'medium',
            description:  `Auto-generated: Lab test "${test.test_type}" FAILED for batch ${test.batch_id ?? 'unknown'}. Test ID: ${test.id}`,
            status:       'open',
            date_reported: new Date().toISOString().split('T')[0],
            batch_id:     test.batch_id ?? null,
          })

          if (!ncError) {
            // Mark test as processed
            await supabase.from('lab_tests').update({ nc_auto_created: ncId }).eq('id', test.id)

            // Notify supervisor
            await createNotification({
              role_target: rule.action_config?.notify_role ?? 'qa',
              title: 'Auto NC Created — Lab Test Failure',
              message: `Lab test "${test.test_type}" failed for batch ${test.batch_id}. NC ${ncId} created automatically.`,
              type: 'warning',
              module: 'laboratory',
              entity_id: test.id,
              entity_type: 'lab_test',
              link: '/non-conformance',
            })

            await logAutomation(rule, 'lab_test', test.id, `created NC ${ncId}`, { nc_id: ncId })
          }
        }
        break
      }

      // ── Supplier quality drop → notify ──────────────────
      case 'supplier_low_quality': {
        const threshold = rule.trigger_config?.threshold ?? 75
        const { data: suppliers } = await supabase
          .from('suppliers')
          .select('id, name, quality_score, status')
          .lt('quality_score', threshold)
          .neq('status', 'suspended')

        for (const s of (suppliers ?? [])) {
          await createNotification({
            role_target: rule.action_config?.notify_role ?? 'qa_manager',
            title: `Supplier Quality Alert: ${s.name}`,
            message: `${s.name} quality score ${s.quality_score}% is below ${threshold}% threshold. Schedule audit or review.`,
            type: 'warning',
            module: 'suppliers',
            entity_id: s.id,
            entity_type: 'supplier',
            link: '/suppliers',
          })
          await logAutomation(rule, 'supplier', s.id, 'quality alert sent', { score: s.quality_score })
        }
        break
      }

      // ── High severity NC → auto-create CAPA ─────────────
      case 'nc_high_severity': {
        const { data: ncs } = await supabase
          .from('non_conformances')
          .select('id, category, description, severity, batch_id')
          .eq('severity', 'high')
          .eq('status', 'open')
          .is('capa_auto_created', null)

        for (const nc of (ncs ?? [])) {
          const { data: newCapa, error } = await supabase.from('capa_issues').insert({
            title:          `NC Auto-CAPA: ${nc.category}`,
            description:    `Auto-generated from high-severity NC ${nc.id}: ${nc.description}`,
            priority:       'high',
            severity:       'high',
            stage:          'investigation',
            source_type:    'nc',
            source_id:      nc.id,
            auto_triggered: true,
            trigger_event:  'nc_high_severity',
          }).select('id').single()

          if (!error && newCapa) {
            await supabase.from('non_conformances').update({ capa_auto_created: newCapa.id }).eq('id', nc.id)
            await createNotification({
              role_target: rule.action_config?.notify_role ?? 'qa_manager',
              title: 'Auto CAPA Created — High Severity NC',
              message: `High severity NC in ${nc.category}. CAPA automatically created for investigation.`,
              type: 'critical',
              module: 'capa',
              entity_id: newCapa.id,
              entity_type: 'capa',
              link: '/capa',
            })
            await logAutomation(rule, 'nc', nc.id, `created CAPA ${newCapa.id}`, { capa_id: newCapa.id })
          }
        }
        break
      }
    }
  }

  // ── Notification helpers ──────────────────────────────────
  async function createNotification(n: {
    user_id?: string
    role_target?: string
    title: string
    message: string
    type: string
    module?: string
    entity_id?: string
    entity_type?: string
    link?: string
  }) {
    // Deduplicate — don't send same notification twice in 24h
    const { data: existing } = await supabase
      .from('notifications')
      .select('id')
      .eq('entity_id', n.entity_id ?? '')
      .eq('entity_type', n.entity_type ?? '')
      .eq('title', n.title)
      .gt('created_at', new Date(Date.now() - 86400000).toISOString())
      .maybeSingle()

    if (existing) return // already notified

    await supabase.from('notifications').insert(n)
  }

  async function fetchNotifications() {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .or(`user_id.eq.${currentUser.value?.id ?? 'none'},role_target.not.is.null`)
      .order('created_at', { ascending: false })
      .limit(50)
    notifications.value = (data ?? []) as any[]
    unreadCount.value = notifications.value.filter((n: any) => !n.is_read).length
  }

  async function markRead(notificationId: string) {
    await supabase.from('notifications').update({
      is_read: true, read_at: new Date().toISOString()
    }).eq('id', notificationId)
    const n = notifications.value.find((n: any) => n.id === notificationId)
    if (n) { n.is_read = true; unreadCount.value = Math.max(0, unreadCount.value - 1) }
  }

  async function markAllRead() {
    await supabase.from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('is_read', false)
    notifications.value.forEach((n: any) => { n.is_read = true })
    unreadCount.value = 0
  }

  // ── Audit log helper ──────────────────────────────────────
  async function logAutomation(rule: any, entityType: string, entityId: string, actionTaken: string, data: any) {
    await supabase.from('automation_log').insert({
      rule_id: rule.id, rule_name: rule.name,
      entity_type: entityType, entity_id: entityId,
      action_taken: actionTaken, action_data: data,
      status: 'success',
    }).catch(() => {})
    // Update rule fire count
    await supabase.from('automation_rules').update({
      last_fired_at: new Date().toISOString(),
      fire_count: (rule.fire_count ?? 0) + 1,
    }).eq('id', rule.id).catch(() => {})
  }

  // Notification type styles
  function notifColor(type: string) {
    const m: Record<string, string> = {
      critical: 'bg-red-50 border-red-200 text-red-800',
      warning:  'bg-amber-50 border-amber-200 text-amber-800',
      success:  'bg-emerald-50 border-emerald-200 text-emerald-800',
      info:     'bg-blue-50 border-blue-200 text-blue-800',
    }
    return m[type] ?? 'bg-slate-50 border-slate-200 text-slate-700'
  }

  return {
    notifications, unreadCount, running,
    runAutomation, fetchNotifications,
    markRead, markAllRead, createNotification,
    notifColor,
  }
}