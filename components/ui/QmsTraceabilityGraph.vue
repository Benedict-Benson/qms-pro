<template>
  <!-- Traceability web: NC ↔ CAPA ↔ Batch ↔ Equipment ↔ Lab ↔ Audit -->
  <div class="space-y-4">
    <!-- Loading -->
    <div v-if="loading" class="py-10 text-center text-slate-400 text-[13px]">
      <div class="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
      Building traceability graph…
    </div>

    <template v-else>
      <!-- Central entity -->
      <div class="flex items-center justify-center">
        <div class="px-5 py-3 rounded-2xl border-2 text-center min-w-[160px]"
          :class="centerStyle(props.entityType)">
          <div class="text-[10px] font-bold uppercase tracking-wider opacity-70">{{ props.entityType }}</div>
          <div class="text-[14px] font-bold mt-0.5 truncate max-w-[200px]">{{ props.entityLabel }}</div>
          <div class="text-[11px] opacity-60 font-mono mt-0.5">{{ props.entityId?.slice(0,12) }}…</div>
        </div>
      </div>

      <!-- Linked entities grid -->
      <div v-if="links.length" class="grid grid-cols-3 gap-3">
        <div v-for="link in links" :key="link.id + link.type"
          class="p-3 rounded-xl border cursor-pointer hover:shadow-md transition-all"
          :class="linkStyle(link.type)"
          @click="emit('navigate', link)">
          <!-- Link type header -->
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" :class="badgeClass(link.type)">
              {{ link.type }}
            </span>
            <div class="flex items-center gap-1">
              <div class="h-1.5 w-10 bg-slate-200 rounded-full overflow-hidden">
                <div class="h-full rounded-full" :class="confBar(link.confidence)" :style="`width:${link.confidence}%`"/>
              </div>
              <span class="text-[9px] text-slate-400">{{ link.confidence }}%</span>
            </div>
          </div>
          <!-- Entity label -->
          <div class="text-[12.5px] font-semibold text-slate-800 leading-snug truncate">{{ link.label }}</div>
          <div class="text-[11px] text-slate-400 mt-0.5 truncate">{{ link.reason }}</div>
          <!-- Arrow indicator -->
          <div class="flex items-center gap-1 mt-2 text-[10px] text-slate-400">
            <span>{{ linkVerb(link.linkType) }}</span>
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </div>
        </div>
      </div>

      <!-- Empty state -->
      <div v-else class="py-8 text-center text-slate-400 text-[13px]">
        <svg class="w-10 h-10 mx-auto mb-3 text-slate-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M8 12h8M12 8v8"/></svg>
        No traceability links found for this {{ props.entityType }}.
        <div v-if="aiLinks.length === 0" class="mt-2">
          <button class="text-blue-600 text-[12px] hover:underline" @click="generateAILinks">
            🤖 Generate AI-suggested links
          </button>
        </div>
      </div>

      <!-- AI-suggested links (not confirmed) -->
      <div v-if="aiLinks.length" class="mt-4">
        <div class="text-[11.5px] font-semibold text-blue-700 mb-2 flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
          AI-Suggested Links (unconfirmed)
        </div>
        <div class="grid grid-cols-3 gap-2">
          <div v-for="al in aiLinks" :key="al.id + al.type"
            class="p-2.5 rounded-xl border border-dashed border-blue-200 bg-blue-50/50">
            <div class="flex items-center justify-between mb-1">
              <span class="text-[10px] font-bold text-blue-700 uppercase">{{ al.type }}</span>
              <span class="text-[9px] text-blue-400">{{ al.confidence }}% conf.</span>
            </div>
            <div class="text-[12px] font-semibold text-slate-700">{{ al.label }}</div>
            <div class="text-[11px] text-slate-500 mt-0.5">{{ al.reason }}</div>
            <button class="mt-2 text-[10.5px] text-blue-600 hover:underline font-medium" @click="confirmLink(al)">
              ✓ Confirm link
            </button>
          </div>
        </div>
      </div>

      <!-- Summary stats -->
      <div v-if="links.length" class="flex gap-4 pt-3 border-t border-slate-100">
        <div v-for="stat in linkStats" :key="stat.type" class="flex items-center gap-2 text-[12px]">
          <div class="w-2.5 h-2.5 rounded-full" :class="dotColor(stat.type)"></div>
          <span class="text-slate-500">{{ stat.type }}:</span>
          <span class="font-semibold text-slate-700">{{ stat.count }}</span>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  entityType: string   // 'nc' | 'capa' | 'batch' | 'equipment' | 'lab_test' | 'audit'
  entityId:   string
  entityLabel: string
}>()

const emit = defineEmits<{
  navigate: [link: any]
}>()

const supabase  = useSupabaseClient() as any
const { analyzeRootCause } = useAIInsights()

const loading  = ref(false)
const links    = ref<any[]>([])
const aiLinks  = ref<any[]>([])

// Load confirmed traceability links from DB
async function loadLinks() {
  loading.value = true
  try {
    const { data } = await supabase
      .from('root_cause_links')
      .select('*')
      .or(`source_id.eq.${props.entityId},target_id.eq.${props.entityId}`)
      .order('confidence', { ascending: false })

    // Enrich each link with label
    const enriched: any[] = []
    for (const l of (data ?? [])) {
      const isSource = l.source_id === props.entityId
      const otherId   = isSource ? l.target_id   : l.source_id
      const otherType = isSource ? l.target_type : l.source_type
      const label = await resolveLabel(otherType, otherId)
      enriched.push({
        id: l.id, type: otherType, entityId: otherId,
        label, reason: l.note ?? '', confidence: l.confidence ?? 80,
        linkType: l.link_type ?? 'related_to',
      })
    }
    links.value = enriched
  } finally {
    loading.value = false
  }
}

// Generate AI-suggested links for NC entities
async function generateAILinks() {
  if (props.entityType !== 'nc') return
  const { data: nc } = await supabase
    .from('non_conformances')
    .select('id,category,description,batch_id,severity,date_reported')
    .eq('id', props.entityId)
    .maybeSingle()
  if (!nc) return

  const result = await analyzeRootCause({
    id: nc.id, category: nc.category, description: nc.description,
    batch_id: nc.batch_id, recurring_count: 0,
  })

  aiLinks.value = (result.links ?? []).map((l: any) => ({
    type: l.type, id: l.id, label: l.id, reason: l.reason,
    confidence: l.confidence, linkType: 'related_to',
  }))
}

async function confirmLink(al: any) {
  await supabase.from('root_cause_links').insert({
    source_type: props.entityType, source_id: props.entityId,
    target_type: al.type, target_id: al.id,
    link_type: al.linkType, confidence: al.confidence,
    note: al.reason, created_by: 'ai_confirmed',
  })
  aiLinks.value = aiLinks.value.filter(l => l.id !== al.id)
  await loadLinks()
}

async function resolveLabel(type: string, id: string): Promise<string> {
  const tableMap: Record<string, { table: string; col: string }> = {
    nc:        { table: 'non_conformances', col: 'category' },
    capa:      { table: 'capa_issues',      col: 'title'    },
    batch:     { table: 'batches',          col: 'product'  },
    equipment: { table: 'equipment',        col: 'name'     },
    lab_test:  { table: 'lab_tests',        col: 'test_type'},
    audit:     { table: 'audits',           col: 'title'    },
    supplier:  { table: 'suppliers',        col: 'name'     },
  }
  const meta = tableMap[type]
  if (!meta) return id
  const { data } = await supabase.from(meta.table).select(meta.col).eq('id', id).maybeSingle()
  return data?.[meta.col] ?? id
}

// ── Styling helpers ───────────────────────────────────────────
const typeColors: Record<string, string> = {
  nc:        'border-red-300    bg-red-50',
  capa:      'border-purple-300 bg-purple-50',
  batch:     'border-blue-300   bg-blue-50',
  equipment: 'border-orange-300 bg-orange-50',
  lab_test:  'border-teal-300   bg-teal-50',
  audit:     'border-indigo-300 bg-indigo-50',
  supplier:  'border-amber-300  bg-amber-50',
}
const typeCenter: Record<string, string> = {
  nc:        'border-red-400    bg-red-100    text-red-800',
  capa:      'border-purple-400 bg-purple-100 text-purple-800',
  batch:     'border-blue-400   bg-blue-100   text-blue-800',
  equipment: 'border-orange-400 bg-orange-100 text-orange-800',
  lab_test:  'border-teal-400   bg-teal-100   text-teal-800',
  audit:     'border-indigo-400 bg-indigo-100 text-indigo-800',
  supplier:  'border-amber-400  bg-amber-100  text-amber-800',
}
const typeBadge: Record<string, string> = {
  nc:        'bg-red-200    text-red-700',
  capa:      'bg-purple-200 text-purple-700',
  batch:     'bg-blue-200   text-blue-700',
  equipment: 'bg-orange-200 text-orange-700',
  lab_test:  'bg-teal-200   text-teal-700',
  audit:     'bg-indigo-200 text-indigo-700',
  supplier:  'bg-amber-200  text-amber-700',
}

function linkStyle(type: string) { return typeColors[type] ?? 'border-slate-200 bg-slate-50' }
function centerStyle(type: string) { return typeCenter[type] ?? 'border-slate-300 bg-slate-100 text-slate-800' }
function badgeClass(type: string) { return typeBadge[type] ?? 'bg-slate-200 text-slate-700' }
function dotColor(type: string) {
  const m: Record<string, string> = { nc: 'bg-red-400', capa: 'bg-purple-400', batch: 'bg-blue-400', equipment: 'bg-orange-400', lab_test: 'bg-teal-400', audit: 'bg-indigo-400' }
  return m[type] ?? 'bg-slate-400'
}
function confBar(confidence: number) {
  if (confidence >= 80) return 'bg-emerald-500'
  if (confidence >= 50) return 'bg-amber-400'
  return 'bg-red-400'
}
function linkVerb(linkType: string): string {
  const m: Record<string, string> = { caused_by: 'Caused by', related_to: 'Related to', triggered: 'Triggered', equipment_used: 'Equipment used' }
  return m[linkType] ?? linkType
}

const linkStats = computed(() => {
  const counts: Record<string, number> = {}
  links.value.forEach(l => { counts[l.type] = (counts[l.type] ?? 0) + 1 })
  return Object.entries(counts).map(([type, count]) => ({ type, count }))
})

onMounted(loadLinks)
watch(() => props.entityId, loadLinks)
</script>