<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">My Portal</h1>
        <p class="page-subtitle">Welcome back, {{ currentUser?.full_name }} · {{ today }}</p>
      </div>
    </div>

    <div class="grid grid-cols-4 gap-4 mb-6">
      <div class="card text-center py-5 cursor-pointer hover:border-blue-200 transition-all" @click="tab = 'training'">
        <div class="text-[30px] font-bold text-blue-600">{{ stats.total }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Assigned Trainings</div>
        <div class="text-[11.5px] text-emerald-600 mt-0.5">{{ stats.done }} completed</div>
      </div>
      <div class="card text-center py-5 cursor-pointer hover:border-amber-200 transition-all" @click="tab = 'training'">
        <div class="text-[30px] font-bold text-amber-500">{{ stats.pending }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Pending Trainings</div>
        <div class="text-[11.5px] font-medium mt-0.5" :class="stats.overdue ? 'text-red-500' : 'text-slate-400'">
          {{ stats.overdue ? stats.overdue + ' overdue!' : 'All on track' }}
        </div>
      </div>
      <div class="card text-center py-5 cursor-pointer hover:border-purple-200 transition-all" @click="tab = 'documents'">
        <div class="text-[30px] font-bold text-purple-600">{{ stats.docsToAck }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Docs to Acknowledge</div>
        <div class="text-[11.5px] text-slate-400 mt-0.5">{{ stats.ackedDocs }} acknowledged</div>
      </div>
      <div class="card text-center py-5 cursor-pointer transition-all" @click="tab = 'profile'">
        <div class="text-[30px] font-bold" :class="stats.expiring ? 'text-red-500' : 'text-emerald-600'">{{ stats.expiring }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Certs Expiring Soon</div>
        <div class="text-[11.5px] mt-0.5" :class="stats.expiring ? 'text-red-500 font-medium' : 'text-emerald-600'">
          {{ stats.expiring ? 'Action required' : 'All valid' }}
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="flex gap-1 p-1 bg-slate-100 rounded-xl mb-5 w-fit">
      <button
        v-for="t in tabs" :key="t.value"
        class="px-4 py-2 rounded-lg text-[13px] font-medium transition-all"
        :class="tab === t.value ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
        @click="tab = t.value"
      >
        {{ t.label }}
        <span v-if="t.badge" class="ml-1.5 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{{ t.badge }}</span>
      </button>
    </div>

    <!-- MY TRAINING -->
    <div v-if="tab === 'training'">
      <div v-if="loading" class="card py-12 text-center text-slate-400 text-[13px]">Loading your training...</div>
      <div v-else-if="!myTraining.length" class="card py-14 text-center">
        <div class="text-[14px] font-semibold text-slate-600 mb-1">No training assigned yet</div>
        <div class="text-[13px] text-slate-400">Your manager will assign programs to you.</div>
      </div>
      <div v-else class="space-y-3">
        <div v-for="t in myTraining" :key="t.id" class="card hover:border-blue-200 transition-colors">
          <div class="flex items-center justify-between gap-4">
            <div class="relative w-12 h-12 shrink-0">
              <svg class="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#f1f5f9" stroke-width="3"/>
                <circle cx="18" cy="18" r="15.9" fill="none"
                  :stroke="t.status === 'completed' ? '#10b981' : '#3b82f6'"
                  stroke-width="3" stroke-dasharray="100"
                  :stroke-dashoffset="100 - (t.progress || 0)"
                  stroke-linecap="round"/>
              </svg>
              <div class="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-700">
                {{ t.progress || 0 }}%
              </div>
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-[14px] font-semibold text-slate-800">{{ t.program?.name }}</div>
              <div class="text-[12px] text-slate-400 mt-0.5">
                {{ t.program?.category }}
                <span v-if="t.program?.is_mandatory" class="ml-2 bg-amber-100 text-amber-700 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase">Mandatory</span>
              </div>
            </div>
            <div class="flex items-center gap-3 shrink-0">
              <span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                :class="{
                  'bg-emerald-100 text-emerald-700': t.status === 'completed',
                  'bg-blue-100 text-blue-700':       t.status === 'in_progress',
                  'bg-slate-100 text-slate-600':     t.status === 'not_started',
                  'bg-red-100 text-red-600':         t.status === 'expired',
                }">
                {{ statusLabel(t.status) }}
              </span>
              <NuxtLink to="/training" class="btn-primary text-[12.5px] py-1.5 px-4">
                {{ t.status === 'completed' ? 'Review' : 'Continue →' }}
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MY DOCUMENTS -->
    <div v-else-if="tab === 'documents'" class="card">
      <div class="flex items-center justify-between mb-4">
        <h3 class="card-title mb-0">Documents to Acknowledge</h3>
      </div>
      <div v-if="!myDocs.length" class="py-10 text-center text-slate-400 text-[13px]">
        <svg class="w-8 h-8 mx-auto mb-2 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        All documents acknowledged
      </div>
      <div v-else class="space-y-3">
        <div v-for="doc in myDocs" :key="doc.id" class="flex items-center gap-4 px-4 py-3.5 border border-slate-200 rounded-xl hover:border-blue-200 transition-colors">
          <div class="w-9 h-9 rounded-lg bg-red-500 flex items-center justify-center text-[9px] font-bold text-white shrink-0">PDF</div>
          <div class="flex-1 min-w-0">
            <div class="text-[13.5px] font-semibold text-slate-800">{{ doc.title }}</div>
            <div class="text-[12px] text-slate-400 mt-0.5">{{ doc.category }} · {{ doc.version ?? 'v1.0' }}</div>
          </div>
          <span class="text-[12px] px-2.5 py-1 rounded-full font-medium"
            :class="doc.acknowledged ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'">
            {{ doc.acknowledged ? '✓ Acknowledged' : 'Pending' }}
          </span>
          <button v-if="!doc.acknowledged" class="btn-primary text-[12.5px] py-1.5 px-4 shrink-0" @click="acknowledgeDoc(doc)">
            Acknowledge
          </button>
        </div>
      </div>
    </div>

    <!-- REPORT NC -->
    <div v-else-if="tab === 'report'" class="card max-w-2xl">
      <h3 class="card-title">Report a Non-Conformance</h3>
      <p class="text-[13px] text-slate-500 mb-5">Spotted an issue? Report it and the QA team will investigate.</p>
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Category *</label>
            <select v-model="ncForm.category" class="qms-input">
              <option value="">Select category</option>
              <option>Temperature Deviation</option>
              <option>Packaging Defect</option>
              <option>pH Level Out of Spec</option>
              <option>Microbiological Failure</option>
              <option>Weight Deviation</option>
              <option>Equipment Malfunction</option>
              <option>Process Deviation</option>
              <option>Contamination</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Severity *</label>
            <select v-model="ncForm.severity" class="qms-input">
              <option value="low">Low — Minor issue</option>
              <option value="medium">Medium — Needs review</option>
              <option value="high">High — Urgent</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Description *</label>
          <textarea v-model="ncForm.description" class="qms-input resize-none" rows="4" placeholder="Describe what you observed, where and when..."/>
        </div>
        <div v-if="ncSuccess" class="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-[13px] text-emerald-800 font-medium">
          <svg class="w-5 h-5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          Reported successfully! The QA team has been notified.
        </div>
        <div v-if="ncError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ ncError }}</div>
        <button class="btn-primary" :disabled="submitting || !ncForm.category || !ncForm.description" @click="submitNC">
          {{ submitting ? 'Submitting...' : 'Submit Report' }}
        </button>
      </div>
    </div>

    <!-- MY PROFILE -->
    <div v-else-if="tab === 'profile'" class="card max-w-xl">
      <h3 class="card-title">My Profile</h3>
      <div class="flex items-center gap-4 p-4 bg-slate-50 rounded-xl mb-5">
        <div class="w-14 h-14 rounded-full bg-navy flex items-center justify-center text-white text-[20px] font-bold">
          {{ currentUser?.full_name?.charAt(0) ?? '?' }}
        </div>
        <div>
          <div class="text-[16px] font-bold text-slate-800">{{ currentUser?.full_name }}</div>
          <div class="mt-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-slate-100 text-slate-600 inline-block capitalize">
            {{ currentUser?.role ?? 'employee' }}
          </div>
          <div class="text-[12px] text-slate-400 mt-1">{{ currentUser?.facility ?? 'Plant A – Main Facility' }}</div>
        </div>
      </div>
      <div class="space-y-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Full Name</label>
          <input v-model="profileForm.full_name" class="qms-input"/>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Department</label>
          <input v-model="profileForm.department" class="qms-input"/>
        </div>
        <div v-if="profileSaved" class="text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg text-[12.5px] border border-emerald-200">Profile updated!</div>
        <button class="btn-primary" :disabled="savingProfile" @click="saveProfile">
          {{ savingProfile ? 'Saving...' : 'Save Changes' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'My Portal — QMS Pro' })
const supabase = useSupabaseClient() as any
const { currentUser, updateProfile, init } = useAuth()

const loading = ref(false)
const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

const tab = ref('training')
const myTraining = ref<any[]>([])
const myDocs = ref<any[]>([])
const stats = ref({ total: 0, done: 0, pending: 0, overdue: 0, docsToAck: 0, ackedDocs: 0, expiring: 0 })

const tabs = computed(() => [
  { label: 'My Training',  value: 'training',  badge: stats.value.pending || null },
  { label: 'My Documents', value: 'documents', badge: stats.value.docsToAck || null },
  { label: 'Report Issue', value: 'report',    badge: null },
  { label: 'My Profile',   value: 'profile',   badge: null },
])

// ── FIX: typed function instead of inline object index ────────
const STATUS_LABELS: Record<string, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed:   'Completed',
  expired:     'Expired',
}
function statusLabel(s: string): string {
  return STATUS_LABELS[s] ?? s
}

// NC form
const ncForm = reactive({ category: '', severity: 'medium', description: '' })
const submitting = ref(false)
const ncSuccess = ref(false)
const ncError = ref('')

async function submitNC() {
  submitting.value = true; ncError.value = ''; ncSuccess.value = false
  try {
    const { error } = await supabase.from('non_conformances').insert({
      id: `NC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`,
      category: ncForm.category,
      severity: ncForm.severity,
      description: ncForm.description,
      status: 'open',
      date_reported: new Date().toISOString().split('T')[0],
    })
    if (error) throw error
    ncSuccess.value = true
    Object.assign(ncForm, { category: '', severity: 'medium', description: '' })
  } catch (e: any) {
    ncError.value = e.message
  } finally {
    submitting.value = false
  }
}

// Profile form
const profileForm = reactive({ full_name: '', department: '' })
const savingProfile = ref(false)
const profileSaved = ref(false)

async function saveProfile() {
  savingProfile.value = true
  await updateProfile({ full_name: profileForm.full_name, department: profileForm.department })
  profileSaved.value = true
  savingProfile.value = false
  setTimeout(() => { profileSaved.value = false }, 3000)
}

async function acknowledgeDoc(doc: any) {
  await supabase.from('document_signatures').insert({
    document_id: doc.id,
    document_title: doc.title,
    action: 'acknowledged',
    performed_by: currentUser.value?.id,
    performed_by_name: currentUser.value?.full_name,
  })
  doc.acknowledged = true
  stats.value.docsToAck = Math.max(0, stats.value.docsToAck - 1)
  stats.value.ackedDocs++
}

onMounted(async () => {
  loading.value = true

  // Make sure auth is initialized before reading currentUser
  await init()

  profileForm.full_name  = currentUser.value?.full_name  ?? ''
  profileForm.department = currentUser.value?.department ?? ''

  const userId = currentUser.value?.id
  if (!userId) { loading.value = false; return }

  // Training records
  const { data: tr } = await supabase
    .from('training_records')
    .select('id, status, expiry_date, score, program:training_programs(id, name, category, is_mandatory)')
    .eq('employee_id', userId)
    .order('created_at', { ascending: false })

  const records = (tr ?? []) as any[]
  for (const r of records) {
    const programId = r.program?.id ?? 'none'
    const { count: total } = await supabase
      .from('training_materials')
      .select('*', { count: 'exact', head: true })
      .eq('program_id', programId)
    const { count: done } = await supabase
      .from('training_acknowledgments')
      .select('*', { count: 'exact', head: true })
      .eq('record_id', r.id)
      .eq('acknowledged', true)
    r.progress = total
      ? Math.round(((done ?? 0) / (total as number)) * 100)
      : (r.status === 'completed' ? 100 : 0)
  }
  myTraining.value = records

  const now = new Date().toISOString().split('T')[0]
  stats.value.total    = records.length
  stats.value.done     = records.filter((r: any) => r.status === 'completed').length
  stats.value.pending  = records.filter((r: any) => r.status !== 'completed').length
  stats.value.overdue  = records.filter((r: any) => r.expiry_date && r.expiry_date < now && r.status !== 'completed').length
  stats.value.expiring = records.filter((r: any) => r.expiry_date && r.expiry_date > now && new Date(r.expiry_date).getTime() - Date.now() < 30 * 86400000).length

  // Documents
  const { data: docs } = await supabase
    .from('documents')
    .select('id, title, category, version, status, file_path')
    .eq('status', 'approved')
    .order('created_at', { ascending: false })

  const docList = (docs ?? []) as any[]
  const { data: sigs } = await supabase
    .from('document_signatures')
    .select('document_id')
    .eq('performed_by', userId)
    .eq('action', 'acknowledged')

  const acked = new Set((sigs ?? []).map((s: any) => s.document_id))
  docList.forEach((d: any) => { d.acknowledged = acked.has(d.id) })
  myDocs.value = docList
  stats.value.docsToAck = docList.filter((d: any) => !d.acknowledged).length
  stats.value.ackedDocs = docList.filter((d: any) => d.acknowledged).length

  loading.value = false
})
</script>