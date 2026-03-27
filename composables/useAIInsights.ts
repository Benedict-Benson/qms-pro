// @ts-nocheck
// composables/useAIInsights.ts
// AI-powered insights engine using Claude API
// Generates: narratives, risk scores, predictions, recommendations

export const useAIInsights = () => {
  const supabase    = useSupabaseClient() as any
  const { currentUser } = useAuth()

  const insights    = ref<any[]>([])
  const riskScores  = ref<any[]>([])
  const generating  = ref(false)
  const lastUpdated = ref<string | null>(null)

  // ── Core AI call via Anthropic API ───────────────────────
  async function callClaude(prompt: string, systemPrompt: string): Promise<string> {
    const start = Date.now()
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          system: systemPrompt,
          messages: [{ role: 'user', content: prompt }],
        }),
      })
      const data = await res.json()
      const text = data.content?.[0]?.text ?? ''

      // Log to audit trail
      await supabase.from('ai_audit_trail').insert({
        user_id:     currentUser.value?.id ?? null,
        action:      'generate_insight',
        tokens_used: data.usage?.input_tokens + data.usage?.output_tokens,
        latency_ms:  Date.now() - start,
        model:       'claude-sonnet-4-6',
      }).catch(() => {}) // non-critical

      return text
    } catch (e) {
      console.error('Claude API error:', e)
      return ''
    }
  }

  // ── System prompt for QMS context ───────────────────────
  const QMS_SYSTEM = `You are an AI quality management analyst for a food manufacturing facility.
You analyze QMS data and provide:
1. Clear, actionable insights in 2-3 sentences
2. Risk assessments with specific reasons
3. Concrete recommendations

Rules:
- Be direct and specific, no vague statements
- Always cite specific numbers from the data
- Focus on ISO 22000, HACCP, and GMP compliance implications
- Prioritize food safety risks above all else
- Output plain text only, no markdown formatting`

  // ── Generate dashboard narrative ─────────────────────────
  async function generateDashboardSummary(data: {
    activeBatches: number
    failedTests: number
    openNCs: number
    overdueEquipment: number
    openCapas: number
    avgSupplierQuality: number
    overdueCapas: number
  }): Promise<string> {
    const cached = await getCachedInsight('dashboard', 'narrative')
    if (cached) return cached

    const prompt = `Current QMS status snapshot:
- Active production batches: ${data.activeBatches}
- Failed QC lab tests: ${data.failedTests}
- Open non-conformances: ${data.openNCs}
- Equipment overdue calibration: ${data.overdueEquipment}
- Open CAPA issues: ${data.openCapas} (${data.overdueCapas} overdue)
- Average supplier quality score: ${data.avgSupplierQuality}%

Generate a 3-sentence executive dashboard summary highlighting the most critical quality risks and one immediate action recommendation.`

    const text = await callClaude(prompt, QMS_SYSTEM)
    await cacheInsight('dashboard', 'narrative', null, null, text, scoreToSeverity(data.failedTests + data.overdueEquipment + data.overdueCapas))
    return text
  }

  // ── Predict batch QC risk ─────────────────────────────────
  async function predictBatchRisk(batch: {
    id: string
    product: string
    line: string
    yield_percentage?: number
    pending_tests?: number
    failed_tests_this_week?: number
    equipment_on_line?: string[]
  }): Promise<{ score: number; level: string; factors: string[]; prediction: string }> {
    const cached = await getCachedRisk('batch', batch.id)
    if (cached) return cached

    const prompt = `Batch risk assessment:
Batch: ${batch.id} — Product: ${batch.product} on Line ${batch.line}
Yield: ${batch.yield_percentage ?? 'unknown'}%
Pending lab tests: ${batch.pending_tests ?? 0}
Failed tests this week on this line: ${batch.failed_tests_this_week ?? 0}
Equipment in use: ${batch.equipment_on_line?.join(', ') ?? 'unknown'}

Calculate a QC failure risk score 0-100 and list 3 specific risk factors.
Respond ONLY with valid JSON: {"score": number, "level": "low|medium|high|critical", "factors": ["reason1","reason2","reason3"], "prediction": "one sentence prediction"}`

    const text = await callClaude(prompt, QMS_SYSTEM)
    try {
      const clean = text.replace(/```json|```/g, '').trim()
      const result = JSON.parse(clean)
      await cacheRiskScore('batch', batch.id, batch.product, result)
      return result
    } catch {
      return { score: 50, level: 'medium', factors: ['Insufficient data'], prediction: 'Monitor closely' }
    }
  }

  // ── Predict CAPA overdue risk ─────────────────────────────
  async function predictCapaRisk(capas: Array<{
    id: string
    title: string
    stage: string
    due_date?: string
    priority: string
    days_in_stage: number
  }>): Promise<Array<{ id: string; risk: number; reason: string }>> {
    if (!capas.length) return []

    const today = new Date().toISOString().split('T')[0]
    const prompt = `CAPA overdue risk assessment for ${capas.length} open issues:
${capas.map(c => `- ${c.id}: "${c.title}" | Stage: ${c.stage} | Priority: ${c.priority} | Due: ${c.due_date ?? 'not set'} | Days in stage: ${c.days_in_stage}`).join('\n')}
Today: ${today}

For each CAPA, calculate overdue risk 0-100 and give a short reason.
Respond ONLY with valid JSON array: [{"id": "...", "risk": number, "reason": "..."}]`

    const text = await callClaude(prompt, QMS_SYSTEM)
    try {
      const clean = text.replace(/```json|```/g, '').trim()
      return JSON.parse(clean)
    } catch {
      return capas.map(c => ({ id: c.id, risk: 50, reason: 'Unable to assess' }))
    }
  }

  // ── Predict equipment calibration risk ───────────────────
  async function predictEquipmentRisk(equipment: Array<{
    id: string
    name: string
    criticality: string
    next_calibration?: string
    last_calibration?: string
    fail_count?: number
  }>): Promise<Array<{ id: string; risk: number; level: string; reason: string }>> {
    if (!equipment.length) return []

    const today = new Date().toISOString().split('T')[0]
    const prompt = `Equipment calibration risk for ${equipment.length} items:
${equipment.map(e => `- ${e.id}: ${e.name} | Criticality: ${e.criticality} | Next cal: ${e.next_calibration ?? 'not set'} | Fail history: ${e.fail_count ?? 0} failures`).join('\n')}
Today: ${today}

Score each item 0-100 risk. Respond ONLY with valid JSON array:
[{"id":"...","risk": number,"level":"low|medium|high|critical","reason":"..."}]`

    const text = await callClaude(prompt, QMS_SYSTEM)
    try {
      const clean = text.replace(/```json|```/g, '').trim()
      return JSON.parse(clean)
    } catch {
      return equipment.map(e => ({ id: e.id, risk: 50, level: 'medium', reason: 'Unable to assess' }))
    }
  }

  // ── Predict supplier quality risk ────────────────────────
  async function predictSupplierRisk(suppliers: Array<{
    id: string
    name: string
    quality_score?: number
    rejection_rate?: number
    nc_count?: number
    last_audit_date?: string
  }>): Promise<Array<{ id: string; risk: number; recommendation: string }>> {
    if (!suppliers.length) return []

    const prompt = `Supplier quality risk analysis for ${suppliers.length} suppliers:
${suppliers.map(s => `- ${s.id}: ${s.name} | Quality: ${s.quality_score ?? 'unknown'}% | Rejection rate: ${s.rejection_rate ?? 0}% | Recent NCs: ${s.nc_count ?? 0} | Last audit: ${s.last_audit_date ?? 'never'}`).join('\n')}

Score each 0-100 risk and give specific recommendation.
Respond ONLY with valid JSON array: [{"id":"...","risk": number,"recommendation":"..."}]`

    const text = await callClaude(prompt, QMS_SYSTEM)
    try {
      const clean = text.replace(/```json|```/g, '').trim()
      return JSON.parse(clean)
    } catch {
      return suppliers.map(s => ({ id: s.id, risk: 50, recommendation: 'Monitor quality scores' }))
    }
  }

  // ── Generate module narrative ─────────────────────────────
  async function generateModuleInsight(module: string, data: Record<string, any>): Promise<string> {
    const cached = await getCachedInsight(module, 'narrative')
    if (cached) return cached

    const prompts: Record<string, string> = {
      production: `Production data: ${JSON.stringify(data)}. Generate a 2-sentence insight about production quality trends and one specific risk to watch.`,
      laboratory: `Lab data: ${JSON.stringify(data)}. Generate a 2-sentence insight about test backlog, failure patterns, and predicted issues.`,
      equipment:  `Equipment data: ${JSON.stringify(data)}. Generate a 2-sentence insight about calibration compliance and top equipment risk.`,
      suppliers:  `Supplier data: ${JSON.stringify(data)}. Generate a 2-sentence insight about supplier quality trends and any at-risk suppliers.`,
      capa:       `CAPA data: ${JSON.stringify(data)}. Generate a 2-sentence insight about resolution velocity, overdue risks, and top concern.`,
    }

    const prompt = prompts[module] ?? `Module ${module} data: ${JSON.stringify(data)}. Generate a brief insight.`
    const text = await callClaude(prompt, QMS_SYSTEM)

    const severity = data.criticalCount > 0 ? 'critical' : data.warningCount > 0 ? 'warning' : 'info'
    await cacheInsight(module, 'narrative', null, null, text, severity)
    return text
  }

  // ── Root cause analysis ───────────────────────────────────
  async function analyzeRootCause(nc: {
    id: string
    category: string
    description: string
    batch_id?: string
    equipment_ids?: string[]
    supplier_id?: string
    recurring_count: number
  }): Promise<{ root_causes: string[]; recommendations: string[]; links: Array<{ type: string; id: string; confidence: number }> }> {
    const prompt = `Root cause analysis for Non-Conformance ${nc.id}:
Category: ${nc.category}
Description: ${nc.description}
Batch affected: ${nc.batch_id ?? 'none'}
Equipment involved: ${nc.equipment_ids?.join(', ') ?? 'unknown'}
Supplier: ${nc.supplier_id ?? 'none'}
Recurrence count: ${nc.recurring_count} times

Identify top 3 root causes, 3 corrective recommendations, and likely related entities.
Respond ONLY with valid JSON:
{
  "root_causes": ["cause1","cause2","cause3"],
  "recommendations": ["action1","action2","action3"],
  "links": [{"type":"equipment|supplier|batch|process","id":"...","confidence":number}]
}`

    const text = await callClaude(prompt, QMS_SYSTEM)
    try {
      const clean = text.replace(/```json|```/g, '').trim()
      return JSON.parse(clean)
    } catch {
      return { root_causes: ['Investigation required'], recommendations: ['Manual review needed'], links: [] }
    }
  }

  // ── Cache helpers ─────────────────────────────────────────
  async function getCachedInsight(module: string, type: string): Promise<string | null> {
    const { data } = await supabase
      .from('ai_insights')
      .select('content')
      .eq('module', module)
      .eq('insight_type', type)
      .gt('expires_at', new Date().toISOString())
      .order('generated_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    return data?.content ?? null
  }

  async function cacheInsight(module: string, type: string, entityType: string | null, entityId: string | null, content: string, severity = 'info') {
    if (!content) return
    await supabase.from('ai_insights').insert({
      module, insight_type: type, entity_type: entityType, entity_id: entityId,
      content, severity,
      expires_at: new Date(Date.now() + 6 * 3600000).toISOString(),
    }).catch(() => {})
  }

  async function getCachedRisk(entityType: string, entityId: string): Promise<any | null> {
    const { data } = await supabase
      .from('risk_scores')
      .select('*')
      .eq('entity_type', entityType)
      .eq('entity_id', entityId)
      .gt('valid_until', new Date().toISOString())
      .maybeSingle()
    if (!data) return null
    return { score: data.risk_score, level: data.risk_level, factors: data.risk_factors, prediction: data.prediction }
  }

  async function cacheRiskScore(entityType: string, entityId: string, entityName: string, result: any) {
    await supabase.from('risk_scores').upsert({
      entity_type: entityType, entity_id: entityId, entity_name: entityName,
      risk_score: result.score, risk_level: result.level,
      risk_factors: result.factors, prediction: result.prediction,
      confidence: result.confidence ?? 75,
      valid_until: new Date(Date.now() + 24 * 3600000).toISOString(),
    }, { onConflict: 'entity_type,entity_id' }).catch(() => {})
  }

  // ── Fetch all cached insights ─────────────────────────────
  async function fetchInsights(module?: string) {
    let q = supabase
      .from('ai_insights')
      .select('*')
      .gt('expires_at', new Date().toISOString())
      .order('generated_at', { ascending: false })
    if (module) q = q.eq('module', module)
    const { data } = await q.limit(20)
    insights.value = (data ?? []) as any[]
  }

  async function fetchRiskScores(entityType?: string) {
    let q = supabase
      .from('risk_scores')
      .select('*')
      .gt('valid_until', new Date().toISOString())
      .order('risk_score', { ascending: false })
    if (entityType) q = q.eq('entity_type', entityType)
    const { data } = await q.limit(50)
    riskScores.value = (data ?? []) as any[]
  }

  // ── Helpers ───────────────────────────────────────────────
  function scoreToSeverity(score: number): string {
    if (score >= 10) return 'critical'
    if (score >= 5) return 'warning'
    return 'info'
  }

  function riskColor(level: string) {
    const m: Record<string, string> = {
      critical: 'text-red-700 bg-red-100',
      high:     'text-orange-700 bg-orange-100',
      medium:   'text-amber-700 bg-amber-100',
      low:      'text-emerald-700 bg-emerald-100',
    }
    return m[level] ?? 'text-slate-600 bg-slate-100'
  }

  function riskBarColor(score: number): string {
    if (score >= 75) return 'bg-red-500'
    if (score >= 50) return 'bg-amber-500'
    if (score >= 25) return 'bg-yellow-400'
    return 'bg-emerald-500'
  }

  return {
    insights, riskScores, generating, lastUpdated,
    generateDashboardSummary,
    predictBatchRisk, predictCapaRisk,
    predictEquipmentRisk, predictSupplierRisk,
    generateModuleInsight, analyzeRootCause,
    fetchInsights, fetchRiskScores,
    riskColor, riskBarColor,
  }
}