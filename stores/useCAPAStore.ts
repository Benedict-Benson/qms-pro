import { defineStore } from 'pinia'
import type { CAPAIssue, CAPAStage } from '~/types'

export const useCAPAStore = defineStore('capa', () => {
  const supabase = useSupabaseClient()

  const items = ref<CAPAIssue[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const byStage = computed(() => {
    const stages: Record<CAPAStage, CAPAIssue[]> = {
      investigation: [],
      root_cause: [],
      corrective_action: [],
      verification: [],
      closed: [],
    }
    items.value.forEach(item => {
      stages[item.stage].push(item)
    })
    return stages
  })

  const stageCounts = computed(() =>
    Object.entries(byStage.value).map(([stage, items]) => ({
      stage,
      count: items.length,
    }))
  )

  async function fetchAll() {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('capa_issues')
        .select(`
          *,
          assigned_to:users!capa_issues_assigned_to_id_fkey(full_name, avatar_initials),
          batch:batches!capa_issues_batch_id_fkey(batch_id)
        `)
        .order('created_at', { ascending: false })

      if (err) throw err
      items.value = data as unknown as CAPAIssue[]
    } catch (e: any) {
      error.value = e.message
    } finally {
      loading.value = false
    }
  }

  async function create(payload: Partial<CAPAIssue>) {
    const { data, error: err } = await supabase
      .from('capa_issues')
      .insert(payload)
      .select()
      .single()
    if (err) throw err
    items.value.unshift(data as CAPAIssue)
    return data
  }

  async function moveStage(id: string, stage: CAPAStage) {
    const { error: err } = await supabase
      .from('capa_issues')
      .update({ stage, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (err) throw err
    const idx = items.value.findIndex(i => i.id === id)
    if (idx !== -1) items.value[idx] = { ...items.value[idx], stage }
  }

  return {
    items, loading, error,
    byStage, stageCounts,
    fetchAll, create, moveStage,
  }
})
