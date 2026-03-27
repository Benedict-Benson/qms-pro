<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Document Control & Compliance</h1>
        <p class="page-subtitle">Manage SOPs, policies, work instructions, and document files</p>
      </div>
      <button class="btn-primary" @click="openCreate">+ New Document</button>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-4 gap-4 mb-6">
      <StatCard label="Total Documents" :value="String(stats.total)" color="blue">
        <template #icon><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></template>
      </StatCard>
      <StatCard label="Approved" :value="String(stats.approved)" color="green">
        <template #icon><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg></template>
      </StatCard>
      <StatCard label="Under Review" :value="String(stats.underReview)" color="orange">
        <template #icon><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/></svg></template>
      </StatCard>
      <StatCard label="Review Due Soon" :value="String(stats.reviewDue)" color="red">
        <template #icon><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></template>
      </StatCard>
    </div>

    <QmsTabs v-model="activeTab" :tabs="tabs" />

    <!-- ── Library ── -->
    <div v-if="activeTab === 'library'" class="card">
      <div class="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h3 class="card-title mb-0">Document Library</h3>
        <div class="flex gap-2.5 flex-wrap">
          <div class="relative">
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input v-model="search" class="qms-input pl-8 w-[200px]" placeholder="Search documents..." @input="applyFilters" />
          </div>
          <select v-model="filterCategory" class="qms-select" @change="applyFilters">
            <option value="">All categories</option>
            <option>Policy</option><option>Procedure</option><option>Work Instruction</option><option>Form</option><option>Certificate</option><option>Report</option>
          </select>
          <select v-model="filterStatus" class="qms-select" @change="applyFilters">
            <option value="">All statuses</option>
            <option value="approved">Approved</option>
            <option value="under_review">Under Review</option>
            <option value="draft">Draft</option>
            <option value="obsolete">Obsolete</option>
          </select>
          <button class="btn-outline text-[12.5px]" @click="exportCSV">↓ Export CSV</button>
        </div>
      </div>

      <div v-if="loading" class="py-10 text-center text-slate-400 text-[13px]">Loading documents...</div>
      <div v-else-if="documents.length === 0" class="py-14 text-center text-slate-400">
        <svg class="w-10 h-10 mx-auto mb-3 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <p class="text-[14px] font-semibold mb-1">No documents yet</p>
        <p class="text-[13px] mb-4">Create your first SOP, policy or work instruction</p>
        <button class="btn-primary text-[13px]" @click="openCreate">+ New Document</button>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="qms-table">
          <thead>
            <tr>
              <th>ID</th><th>Title</th><th>Category</th><th>Version</th><th>File Attached</th><th>Status</th><th>Next Review</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="doc in documents" :key="doc.id" class="hover:bg-slate-50/60">
              <td class="font-mono text-[12px] text-slate-500">{{ doc.id }}</td>
              <td>
                <div class="font-semibold text-[13.5px] text-slate-800">{{ doc.title }}</div>
                <div v-if="doc.notes" class="text-[11.5px] text-slate-400 truncate max-w-[200px]">{{ doc.notes }}</div>
              </td>
              <td>
                <span class="bg-slate-100 border border-slate-200 rounded px-2 py-0.5 text-[12px] text-slate-600">{{ doc.category ?? '—' }}</span>
              </td>
              <td class="font-mono text-[12.5px]">{{ doc.version ?? 'v1.0' }}</td>
              <td>
                <div v-if="doc.file_path" class="flex items-center gap-2">
                  <div class="w-6 h-6 rounded flex items-center justify-center text-[9px] font-bold text-white shrink-0" :class="fileIconBg(doc.file_type)">
                    {{ fileExt(doc.file_name) }}
                  </div>
                  <button class="text-blue-600 text-[12.5px] hover:underline truncate max-w-[130px]" :title="doc.file_name" @click="openPreview(doc)">
                    {{ doc.file_name }}
                  </button>
                </div>
                <button v-else class="text-[12px] text-slate-400 italic hover:text-blue-500 hover:not-italic" @click="openEdit(doc)">+ Attach file</button>
              </td>
              <td><QmsBadge :status="doc.status" :label="fmt.statusLabel(doc.status)" /></td>
              <td>
                <span class="text-[13px]" :class="isOverdue(doc.next_review) ? 'text-red-500 font-semibold' : 'text-slate-500'">
                  {{ doc.next_review ?? '—' }}
                </span>
                <span v-if="isOverdue(doc.next_review)" class="ml-1 text-[9px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-bold uppercase">Overdue</span>
              </td>
              <td>
                <div class="flex items-center gap-2">
                  <button class="text-blue-600 text-[13px] hover:underline" @click="openEdit(doc)">Edit</button>
                  <button v-if="doc.file_path" class="text-slate-500 text-[13px] hover:text-blue-600" title="Download" @click="downloadFile(doc)">↓</button>
                  <button v-if="doc.status !== 'approved'" class="text-emerald-600 text-[13px] hover:underline" @click="quickApprove(doc)">Approve</button>
                  <button class="text-slate-300 text-[13px] hover:text-red-500 transition-colors" title="Delete" @click="askDelete(doc)">✕</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ── Workflow ── -->
    <div v-else-if="activeTab === 'workflow'" class="card">
      <div class="flex items-center justify-between mb-5">
        <h3 class="card-title mb-0">Approval Workflow</h3>
        <span class="text-[12.5px] text-slate-400">{{ pendingDocs.length }} document(s) pending approval</span>
      </div>
      <div v-if="pendingDocs.length === 0" class="py-12 text-center text-slate-400 text-[13.5px]">
        <svg class="w-8 h-8 mx-auto mb-3 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="20 6 9 17 4 12"/></svg>
        All documents are approved — no pending reviews
      </div>
      <div v-else class="space-y-3">
        <div
          v-for="doc in pendingDocs" :key="doc.id"
          class="flex items-center justify-between px-4 py-4 border border-slate-200 rounded-xl hover:border-blue-200 hover:bg-blue-50/20 transition-colors"
        >
          <div class="flex items-center gap-4">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-[11px] font-bold text-white" :class="fileIconBg(doc.file_type)">
              {{ doc.file_name ? fileExt(doc.file_name) : 'DOC' }}
            </div>
            <div>
              <div class="text-[14px] font-semibold text-slate-800">{{ doc.title }}</div>
              <div class="text-[12px] text-slate-400 mt-0.5">{{ doc.id }} · {{ doc.category }} · {{ doc.version }}</div>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <QmsBadge :status="doc.status" :label="fmt.statusLabel(doc.status)" />
            <button v-if="doc.file_path" class="btn-outline text-[12px] py-1.5 px-3" @click="openPreview(doc)">Preview</button>
            <button class="btn-outline text-[12px] py-1.5 px-3 text-amber-600 border-amber-200 hover:bg-amber-50" @click="sendForRevision(doc)">Revise</button>
            <button class="btn-primary text-[12px] py-1.5 px-4" @click="quickApprove(doc)">✓ Approve</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Signatures ── -->
    <div v-else class="card">
      <h3 class="card-title">Electronic Signatures Log</h3>
      <div v-if="loadingSigs" class="py-8 text-center text-slate-400 text-[13px]">Loading...</div>
      <div v-else class="overflow-x-auto">
        <table class="qms-table">
          <thead><tr><th>Document</th><th>Action</th><th>Performed By</th><th>Date & Time</th><th>Status</th></tr></thead>
          <tbody>
            <tr v-for="s in sigLog" :key="s.id">
              <td>
                <div class="font-medium text-[13px]">{{ s.document_title ?? s.document_id }}</div>
                <div class="font-mono text-[11.5px] text-slate-400">{{ s.document_id }}</div>
              </td>
              <td><span class="capitalize text-[13px] font-medium">{{ s.action?.replace(/_/g, ' ') }}</span></td>
              <td class="text-[13px]">{{ s.performed_by_name ?? '—' }}</td>
              <td class="text-[12.5px] text-slate-500">{{ s.created_at?.replace('T', ' ').split('.')[0] }}</td>
              <td><QmsBadge status="approved" label="Verified" /></td>
            </tr>
            <tr v-if="sigLog.length === 0">
              <td colspan="5" class="text-center py-10 text-slate-400 text-[13px]">No signature records yet. Approve documents to create records.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ── CREATE MODAL ── -->
    <QmsModal v-model="showCreate" title="New Document" :max-width="640">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="qms-label">Document ID *</label>
            <input v-model="form.id" class="qms-input" placeholder="DOC-2024-157" />
          </div>
          <div>
            <label class="qms-label">Version</label>
            <input v-model="form.version" class="qms-input" placeholder="v1.0" />
          </div>
        </div>
        <div>
          <label class="qms-label">Title *</label>
          <input v-model="form.title" class="qms-input" placeholder="e.g. Pasteurization Standard Operating Procedure" />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="qms-label">Category</label>
            <select v-model="form.category" class="qms-select w-full">
              <option>Policy</option><option>Procedure</option><option>Work Instruction</option>
              <option>Form</option><option>Certificate</option><option>Report</option>
            </select>
          </div>
          <div>
            <label class="qms-label">Status</label>
            <select v-model="form.status" class="qms-select w-full">
              <option value="draft">Draft</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="qms-label">Next Review Date</label>
            <input v-model="form.next_review" type="date" class="qms-input" />
          </div>
          <div>
            <label class="qms-label">Department</label>
            <select v-model="form.department" class="qms-select w-full">
              <option value="">All Departments</option>
              <option>Quality Assurance</option><option>Production</option>
              <option>Laboratory</option><option>Maintenance</option><option>HR</option><option>Management</option>
            </select>
          </div>
        </div>
        <div>
          <label class="qms-label">Notes / Description</label>
          <textarea v-model="form.notes" class="qms-input resize-none" rows="2" placeholder="Brief description..." />
        </div>
        <div>
          <label class="qms-label">Attach Document File <span class="text-slate-400 font-normal">(optional)</span></label>
          <FileUpload
            folder="documents"
            :multiple="false"
            hint="PDF, Word, Excel, PowerPoint up to 50MB"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
            @uploaded="files => { createFile = files[0] ?? null }"
          />
        </div>
        <div v-if="createError" class="flex items-start gap-2 text-[12.5px] text-red-600 bg-red-50 px-3 py-2.5 rounded-lg border border-red-200">
          <svg class="w-4 h-4 mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{{ createError }}</span>
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreate = false">Cancel</button>
        <button class="btn-primary" :disabled="creating" @click="handleCreate">
          <span v-if="creating" class="flex items-center gap-2">
            <svg class="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 12a9 9 0 0 1 9-9"/></svg>
            Creating...
          </span>
          <span v-else>Create Document</span>
        </button>
      </template>
    </QmsModal>

    <!-- ── EDIT MODAL ── -->
    <QmsModal v-if="selected" v-model="showEdit" :title="`Edit — ${selected.title}`" :max-width="640">
      <div class="space-y-4">
        <div class="grid grid-cols-3 gap-3 text-center">
          <div class="bg-slate-50 rounded-xl px-4 py-3">
            <p class="text-[10.5px] text-slate-400 uppercase tracking-wider mb-1">Document ID</p>
            <p class="font-mono text-[12.5px] font-bold text-slate-700">{{ selected.id }}</p>
          </div>
          <div class="bg-slate-50 rounded-xl px-4 py-3">
            <p class="text-[10.5px] text-slate-400 uppercase tracking-wider mb-1">Category</p>
            <p class="text-[13px] font-semibold text-slate-700">{{ selected.category ?? '—' }}</p>
          </div>
          <div class="bg-slate-50 rounded-xl px-4 py-3">
            <p class="text-[10.5px] text-slate-400 uppercase tracking-wider mb-1">Created</p>
            <p class="text-[13px] font-semibold text-slate-700">{{ selected.created_at?.split('T')[0] }}</p>
          </div>
        </div>
        <hr class="border-slate-100" />
        <div>
          <label class="qms-label">Title</label>
          <input v-model="eForm.title" class="qms-input" />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="qms-label">Version</label>
            <input v-model="eForm.version" class="qms-input" placeholder="v1.2" />
          </div>
          <div>
            <label class="qms-label">Status</label>
            <select v-model="eForm.status" class="qms-select w-full">
              <option value="draft">Draft</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="obsolete">Obsolete</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="qms-label">Next Review Date</label>
            <input v-model="eForm.next_review" type="date" class="qms-input" />
          </div>
          <div>
            <label class="qms-label">Department</label>
            <select v-model="eForm.department" class="qms-select w-full">
              <option value="">All Departments</option>
              <option>Quality Assurance</option><option>Production</option>
              <option>Laboratory</option><option>Maintenance</option><option>HR</option><option>Management</option>
            </select>
          </div>
        </div>
        <div>
          <label class="qms-label">Revision Notes</label>
          <textarea v-model="eForm.notes" class="qms-input resize-none" rows="2" />
        </div>

        <!-- File management -->
        <div>
          <label class="qms-label">Document File</label>
          <!-- Existing -->
          <div v-if="selected.file_path && !replacing" class="flex items-center gap-3 px-3 py-3 bg-emerald-50 border border-emerald-200 rounded-xl">
            <div class="w-8 h-8 rounded-lg flex items-center justify-center text-[9px] font-bold text-white shrink-0" :class="fileIconBg(selected.file_type)">
              {{ fileExt(selected.file_name) }}
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-[13px] font-medium text-slate-700 truncate">{{ selected.file_name }}</div>
              <div class="text-[11.5px] text-slate-400">{{ fmtSize(selected.file_size) }}</div>
            </div>
            <button class="text-blue-600 text-[12.5px] hover:underline" @click="openPreview(selected)">Preview</button>
            <button class="text-amber-600 text-[12.5px] hover:underline" @click="replacing = true">Replace</button>
          </div>
          <FileUpload
            v-if="!selected.file_path || replacing"
            folder="documents"
            :multiple="false"
            hint="PDF, Word, Excel, PowerPoint up to 50MB"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
            @uploaded="files => { editFile = files[0] ?? null }"
          />
          <button v-if="replacing" class="text-[12px] text-slate-400 hover:text-slate-600 mt-1.5" @click="replacing = false">← Keep existing file</button>
        </div>

        <div v-if="editError" class="text-[12.5px] text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ editError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline text-red-500 border-red-200 hover:bg-red-50 mr-auto" @click="askDelete(selected)">Delete</button>
        <button class="btn-outline" @click="showEdit = false">Cancel</button>
        <button class="btn-primary" :disabled="saving" @click="handleSave">
          <span v-if="saving">Saving...</span><span v-else>Save Changes</span>
        </button>
      </template>
    </QmsModal>

    <!-- ── DELETE CONFIRM ── -->
    <QmsModal v-model="showDelete" title="Delete Document" :max-width="420">
      <div class="space-y-3">
        <div class="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <svg class="w-6 h-6 text-red-500 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <div>
            <p class="text-[13.5px] font-semibold text-red-800">This cannot be undone</p>
            <p class="text-[12.5px] text-red-600 mt-0.5">The document record and any attached file will be permanently deleted.</p>
          </div>
        </div>
        <p class="text-[13.5px] text-slate-600">Delete <strong>{{ deleteTarget?.title }}</strong>?</p>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showDelete = false">Cancel</button>
        <button class="bg-red-600 text-white text-[13.5px] font-medium px-5 py-2 rounded-lg hover:bg-red-700 transition-colors" :disabled="deleting" @click="handleDelete">
          <span v-if="deleting">Deleting...</span><span v-else>Yes, Delete</span>
        </button>
      </template>
    </QmsModal>

    <!-- ── FILE PREVIEW ── -->
    <Teleport to="body">
      <div
        v-if="previewUrl"
        class="fixed inset-0 z-[200] flex items-center justify-center p-4"
        style="background: rgba(0,0,0,0.78)"
        @click.self="previewUrl = ''"
      >
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-5xl flex flex-col overflow-hidden" style="max-height: 92vh">
          <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
            <div>
              <div class="text-[15px] font-semibold text-slate-800">{{ previewDoc?.title }}</div>
              <div class="text-[12px] text-slate-400 mt-0.5">{{ previewDoc?.file_name }} · {{ fmtSize(previewDoc?.file_size) }}</div>
            </div>
            <div class="flex items-center gap-2">
              <button class="btn-outline text-[12.5px] py-1.5 px-3" @click="downloadFile(previewDoc)">↓ Download</button>
              <button class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100" @click="previewUrl = ''">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
          <div class="flex-1 min-h-0 overflow-auto">
            <iframe v-if="isPdf" :src="previewUrl" class="w-full border-0" style="height: 75vh" />
            <img v-else-if="isImage" :src="previewUrl" class="max-w-full mx-auto p-6" />
            <div v-else class="flex flex-col items-center justify-center py-20 text-slate-400">
              <svg class="w-14 h-14 mb-4 text-slate-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <p class="text-[14px] font-medium text-slate-500 mb-3">Preview unavailable for this file type</p>
              <button class="btn-primary text-[13px]" @click="downloadFile(previewDoc)">↓ Download to view</button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'Documents — QMS Pro' })
const fmt = useFormatters()
const supabase = useSupabaseClient() as any
const user = useSupabaseUser()

// ── State ─────────────────────────────────────────────────────
const loading = ref(false)
const loadingSigs = ref(false)
const allDocs = ref<any[]>([])
const documents = ref<any[]>([])
const sigLog = ref<any[]>([])
const stats = ref({ total: 0, approved: 0, underReview: 0, reviewDue: 0 })

const activeTab = ref('library')
const tabs = [
  { label: 'Documents', value: 'library' },
  { label: 'Approval Workflow', value: 'workflow' },
  { label: 'Electronic Signatures', value: 'signatures' },
]
const search = ref('')
const filterCategory = ref('')
const filterStatus = ref('')

// Create
const showCreate = ref(false)
const creating = ref(false)
const createError = ref('')
const createFile = ref<any>(null)
const form = reactive({ id: '', title: '', category: 'Procedure', version: 'v1.0', status: 'draft', next_review: '', notes: '', department: '' })

// Edit
const showEdit = ref(false)
const selected = ref<any>(null)
const eForm = reactive({ title: '', version: '', status: '', next_review: '', notes: '', department: '' })
const editFile = ref<any>(null)
const replacing = ref(false)
const saving = ref(false)
const editError = ref('')

// Delete
const showDelete = ref(false)
const deleteTarget = ref<any>(null)
const deleting = ref(false)

// Preview
const previewUrl = ref('')
const previewDoc = ref<any>(null)
const isPdf = computed(() => previewDoc.value?.file_type?.includes('pdf'))
const isImage = computed(() => previewDoc.value?.file_type?.includes('image'))
const pendingDocs = computed(() => allDocs.value.filter((d: any) => ['draft', 'under_review'].includes(d.status)))

// ── Utils ─────────────────────────────────────────────────────
function isOverdue(d?: string) { return !!d && d < new Date().toISOString().split('T')[0] }

function fileIconBg(type?: string) {
  if (!type) return 'bg-slate-400'
  if (type.includes('pdf')) return 'bg-red-500'
  if (type.includes('word') || type.includes('doc')) return 'bg-blue-600'
  if (type.includes('sheet') || type.includes('excel') || type.includes('csv')) return 'bg-emerald-600'
  if (type.includes('presentation') || type.includes('powerpoint')) return 'bg-orange-500'
  if (type.includes('image')) return 'bg-purple-500'
  return 'bg-slate-500'
}

function fileExt(name?: string) { return (name?.split('.').pop() ?? 'file').toUpperCase().slice(0, 4) }

function fmtSize(b?: number) {
  if (!b) return ''
  if (b < 1024) return b + ' B'
  if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB'
  return (b / (1024 * 1024)).toFixed(1) + ' MB'
}

// ── Fetch ─────────────────────────────────────────────────────
async function fetchAll() {
  loading.value = true
  const { data, error } = await supabase
    .from('documents')
    .select('id,title,category,version,status,next_review,notes,department,file_path,file_name,file_size,file_type,created_at,updated_at')
    .order('created_at', { ascending: false })
  if (error) console.error('[Documents]', error.message)
  allDocs.value = data ?? []
  applyFilters()
  calcStats()
  loading.value = false
}

async function fetchSigs() {
  loadingSigs.value = true
  const { data } = await supabase
    .from('document_signatures')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50)
  sigLog.value = data ?? []
  loadingSigs.value = false
}

function applyFilters() {
  let r = allDocs.value
  if (search.value) { const s = search.value.toLowerCase(); r = r.filter((d: any) => d.title?.toLowerCase().includes(s) || d.id?.toLowerCase().includes(s)) }
  if (filterCategory.value) r = r.filter((d: any) => d.category === filterCategory.value)
  if (filterStatus.value) r = r.filter((d: any) => d.status === filterStatus.value)
  documents.value = r
}

function calcStats() {
  const a = allDocs.value
  const soon = new Date(); soon.setDate(soon.getDate() + 90)
  stats.value = {
    total: a.length,
    approved: a.filter((d: any) => d.status === 'approved').length,
    underReview: a.filter((d: any) => d.status === 'under_review').length,
    reviewDue: a.filter((d: any) => d.next_review && d.next_review <= soon.toISOString().split('T')[0]).length,
  }
}

// ── Open Modals ───────────────────────────────────────────────
function openCreate() {
  const ids = allDocs.value.map((d: any) => parseInt(d.id?.replace(/\D/g, '') ?? '155')).filter(Boolean)
  const nextId = ids.length ? Math.max(...ids) + 1 : 156
  Object.assign(form, { id: `DOC-2024-${nextId}`, title: '', category: 'Procedure', version: 'v1.0', status: 'draft', next_review: '', notes: '', department: '' })
  createError.value = ''
  createFile.value = null
  showCreate.value = true
}

function openEdit(doc: any) {
  selected.value = doc
  Object.assign(eForm, { title: doc.title, version: doc.version ?? 'v1.0', status: doc.status, next_review: doc.next_review ?? '', notes: doc.notes ?? '', department: doc.department ?? '' })
  editFile.value = null
  replacing.value = false
  editError.value = ''
  showEdit.value = true
}

function askDelete(doc: any) {
  deleteTarget.value = doc
  showEdit.value = false
  showDelete.value = true
}

// ── Preview / Download ────────────────────────────────────────
async function openPreview(doc: any) {
  if (!doc?.file_path) return
  const { data } = await supabase.storage.from('qms-documents').createSignedUrl(doc.file_path, 600)
  if (data?.signedUrl) { previewDoc.value = doc; previewUrl.value = data.signedUrl }
}

async function downloadFile(doc: any) {
  if (!doc?.file_path) return
  const { data } = await supabase.storage.from('qms-documents').createSignedUrl(doc.file_path, 3600)
  if (data?.signedUrl) {
    const a = document.createElement('a'); a.href = data.signedUrl; a.download = doc.file_name ?? 'document'; a.click()
  }
}

// ── Create ────────────────────────────────────────────────────
async function handleCreate() {
  createError.value = ''
  if (!form.id.trim()) { createError.value = 'Document ID is required.'; return }
  if (!form.title.trim()) { createError.value = 'Title is required.'; return }

  creating.value = true
  try {
    const payload: Record<string, any> = {
      id: form.id.trim(),
      title: form.title.trim(),
      category: form.category,
      version: form.version || 'v1.0',
      status: form.status,
      next_review: form.next_review || null,
      notes: form.notes || null,
      department: form.department || null,
    }
    // attach file metadata if uploaded
    if (createFile.value) {
      payload.file_path = createFile.value.path
      payload.file_name = createFile.value.name
      payload.file_size = createFile.value.size
      payload.file_type = createFile.value.type
    }

    const { error } = await supabase.from('documents').insert([payload])
    if (error) throw new Error(error.message)

    if (form.status === 'approved') await logSig(form.id, form.title, 'approved')
    await fetchAll()
    showCreate.value = false
  } catch (e: any) {
    createError.value = e.message ?? 'Failed to create document. Check Supabase schema.'
  } finally {
    creating.value = false
  }
}

// ── Save Edit ─────────────────────────────────────────────────
async function handleSave() {
  editError.value = ''
  if (!eForm.title.trim()) { editError.value = 'Title is required.'; return }
  saving.value = true
  try {
    const payload: Record<string, any> = {
      title: eForm.title.trim(),
      version: eForm.version,
      status: eForm.status,
      next_review: eForm.next_review || null,
      notes: eForm.notes || null,
      department: eForm.department || null,
      updated_at: new Date().toISOString(),
    }
    if (editFile.value) {
      payload.file_path = editFile.value.path
      payload.file_name = editFile.value.name
      payload.file_size = editFile.value.size
      payload.file_type = editFile.value.type
    }
    const { error } = await supabase.from('documents').update(payload).eq('id', selected.value.id)
    if (error) throw new Error(error.message)
    if (eForm.status === 'approved' && selected.value.status !== 'approved') {
      await logSig(selected.value.id, eForm.title, 'approved')
    }
    await fetchAll()
    showEdit.value = false
  } catch (e: any) {
    editError.value = e.message
  } finally {
    saving.value = false
  }
}

// ── Delete ────────────────────────────────────────────────────
async function handleDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    if (deleteTarget.value.file_path) {
      await supabase.storage.from('qms-documents').remove([deleteTarget.value.file_path])
    }
    await supabase.from('documents').delete().eq('id', deleteTarget.value.id)
    allDocs.value = allDocs.value.filter((d: any) => d.id !== deleteTarget.value.id)
    applyFilters(); calcStats()
    showDelete.value = false
  } finally {
    deleting.value = false
  }
}

// ── Approve / Revise ──────────────────────────────────────────
async function quickApprove(doc: any) {
  await supabase.from('documents').update({ status: 'approved', updated_at: new Date().toISOString() }).eq('id', doc.id)
  await logSig(doc.id, doc.title, 'approved')
  const i = allDocs.value.findIndex((d: any) => d.id === doc.id)
  if (i !== -1) allDocs.value[i] = { ...allDocs.value[i], status: 'approved' }
  applyFilters(); calcStats()
}

async function sendForRevision(doc: any) {
  await supabase.from('documents').update({ status: 'draft', updated_at: new Date().toISOString() }).eq('id', doc.id)
  await logSig(doc.id, doc.title, 'revision_requested')
  const i = allDocs.value.findIndex((d: any) => d.id === doc.id)
  if (i !== -1) allDocs.value[i] = { ...allDocs.value[i], status: 'draft' }
  applyFilters(); calcStats()
}

async function logSig(docId: string, docTitle: string, action: string) {
  try {
    await supabase.from('document_signatures').insert([{
      document_id: docId,
      document_title: docTitle,
      action,
      performed_by: user.value?.id ?? null,
      performed_by_name: user.value?.email ?? 'System',
    }])
  } catch { /* table may not exist yet */ }
}

// ── Export ────────────────────────────────────────────────────
function exportCSV() {
  const rows = [
    ['ID', 'Title', 'Category', 'Version', 'Status', 'File', 'Next Review', 'Department'],
    ...documents.value.map((d: any) => [d.id, d.title, d.category ?? '', d.version ?? '', d.status, d.file_name ?? '', d.next_review ?? '', d.department ?? '']),
  ]
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = `documents-${new Date().toISOString().split('T')[0]}.csv`
  a.click()
}

watch(activeTab, tab => { if (tab === 'signatures') fetchSigs() })
onMounted(() => fetchAll())
</script>

<style scoped>
.qms-label {
  @apply block text-[12.5px] font-medium text-slate-600 mb-1.5;
}
</style>