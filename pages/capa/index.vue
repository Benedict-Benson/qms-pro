<template>
  <div>
    <!-- ══════ HEADER ══════ -->
    <div class="page-header">
      <div>
        <h1 class="page-title">CAPA Management</h1>
        <p class="page-subtitle">Corrective &amp; Preventive Actions — Full traceability: CAPA → NC → Audit</p>
      </div>
      <div class="flex gap-2">
        <button class="btn-outline text-[13px]" @click="activeView='kanban'" :class="activeView==='kanban'?'bg-slate-100':''">⬛ Kanban</button>
        <button class="btn-outline text-[13px]" @click="activeView='list'"   :class="activeView==='list'  ?'bg-slate-100':''">☰ List</button>
        <button class="btn-primary" @click="openCreate()">+ New CAPA</button>
      </div>
    </div>

    <!-- ══════ STATS BAR ══════ -->
    <div class="flex gap-3 mb-6 flex-wrap">
      <div class="card text-center py-4 px-5 cursor-pointer hover:ring-2 ring-blue-300 transition-all min-w-[80px]"
        @click="fStage=''" :class="fStage===''?'ring-2 ring-blue-400':''">
        <div class="text-[28px] font-black text-blue-600">{{ allIssues.length }}</div>
        <div class="text-[11px] text-slate-500 mt-0.5 uppercase tracking-wider">Total</div>
      </div>
      <div v-for="col in kanbanCols" :key="col.stage"
        class="card text-center py-4 px-5 cursor-pointer transition-all min-w-[80px]"
        :class="fStage===col.stage ? 'ring-2' : 'hover:ring-2 ring-slate-200'"
        @click="fStage = fStage===col.stage ? '' : col.stage">
        <div class="text-[28px] font-black" :style="{ color: col.accent }">{{ stageCounts[col.stage] ?? 0 }}</div>
        <div class="text-[11px] text-slate-500 mt-0.5 uppercase tracking-wider">{{ col.short }}</div>
      </div>
      <div class="card text-center py-4 px-5 bg-red-50 border-red-200 min-w-[80px]">
        <div class="text-[28px] font-black text-red-600">{{ overdueCount }}</div>
        <div class="text-[11px] text-red-500 mt-0.5 uppercase tracking-wider">Overdue</div>
      </div>
    </div>

    <!-- ══════ FILTERS ══════ -->
    <div class="flex gap-2 mb-5 flex-wrap items-center">
      <div class="relative">
        <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <input v-model="search" class="qms-input pl-8 w-52 text-[13px]" placeholder="Search CAPA..." />
      </div>
      <select v-model="fPriority" class="qms-select text-[13px]">
        <option value="">All priorities</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>
      <select v-model="fStage" class="qms-select text-[13px]">
        <option value="">All stages</option>
        <option v-for="col in kanbanCols" :key="col.stage" :value="col.stage">{{ col.label }}</option>
      </select>
      <label class="flex items-center gap-1.5 text-[13px] text-slate-600 cursor-pointer">
        <input type="checkbox" v-model="fOverdueOnly" class="rounded" /> Overdue only
      </label>
      <label class="flex items-center gap-1.5 text-[13px] text-slate-600 cursor-pointer">
        <input type="checkbox" v-model="fEscalated" class="rounded" /> Escalated
      </label>
      <span class="ml-auto text-[12.5px] text-slate-500">{{ filteredIssues.length }} issues</span>
    </div>

    <div v-if="loading" class="py-16 text-center text-slate-400 text-[14px]">Loading CAPA issues...</div>

    <!-- ══════ KANBAN VIEW ══════ -->
    <div v-else-if="activeView==='kanban'" class="flex gap-4 overflow-x-auto pb-4">
      <div v-for="col in kanbanCols" :key="col.stage"
        class="min-w-[270px] w-[270px] flex-shrink-0 rounded-2xl p-3"
        :style="{ background: col.bg }">
        <div class="flex items-center justify-between mb-3">
          <span class="text-[13px] font-bold text-slate-700">{{ col.label }}</span>
          <span class="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
            :style="{ background: col.accent }">{{ issuesByStage(col.stage).length }}</span>
        </div>

        <div v-for="card in issuesByStage(col.stage)" :key="card.id"
          class="bg-white border border-slate-200 rounded-xl p-3 mb-2 last:mb-0 cursor-pointer hover:shadow-md transition-shadow"
          @click="openDetail(card)">
          <div class="flex gap-1 mb-1.5 flex-wrap">
            <span v-if="isOverdue(card)" class="cbadge bg-red-100 text-red-700">OVERDUE</span>
            <span v-if="card.escalated"  class="cbadge bg-orange-100 text-orange-700">ESCALATED</span>
            <span v-if="card.nc_id"      class="cbadge bg-blue-100 text-blue-700">NC</span>
            <span v-if="card.audit_id"   class="cbadge bg-purple-100 text-purple-700">AUDIT</span>
          </div>
          <div class="text-[13px] font-semibold text-slate-800 leading-snug mb-1">{{ card.title }}</div>
          <div class="text-[11.5px] text-slate-400 line-clamp-2 mb-2">{{ card.description }}</div>
          <div class="flex items-center justify-between text-[11.5px]">
            <span class="text-slate-500 truncate max-w-[110px]">{{ card.assigned_to || '—' }}</span>
            <span :class="isOverdue(card) ? 'text-red-500 font-semibold' : 'text-slate-400'">{{ card.due_date || '—' }}</span>
          </div>
          <div class="mt-2 flex items-center justify-between">
            <span class="cbadge"
              :class="{
                'bg-red-100 text-red-700': card.priority==='high',
                'bg-amber-100 text-amber-700': card.priority==='medium',
                'bg-emerald-100 text-emerald-700': card.priority==='low',
              }">{{ (card.priority||'medium').toUpperCase() }}</span>
            <div v-if="card.stage==='closed' && card.effectiveness_rating" class="flex gap-px">
              <span v-for="i in 5" :key="i" class="text-[12px]"
                :class="i <= card.effectiveness_rating ? 'text-amber-400' : 'text-slate-200'">★</span>
            </div>
          </div>
          <div class="flex gap-1 mt-2 flex-wrap" @click.stop>
            <button v-for="s in stagesExcept(col.stage)" :key="s.stage"
              class="text-[10px] px-1.5 py-0.5 rounded border border-slate-200 hover:bg-blue-50 hover:border-blue-300 text-slate-500 hover:text-blue-600"
              @click="handleMove(card.id, s.stage)">→ {{ s.short }}</button>
          </div>
        </div>

        <div class="text-slate-400 text-[12.5px] cursor-pointer hover:text-blue-600 mt-1 py-2 px-1"
          @click="openCreateForStage(col.stage)">+ Add Issue</div>
      </div>
    </div>

    <!-- ══════ LIST VIEW ══════ -->
    <div v-else class="card overflow-x-auto">
      <table class="qms-table">
        <thead>
          <tr>
            <th>ID</th><th>Title</th><th>Stage</th><th>Priority</th>
            <th>Assigned</th><th>Due Date</th><th>Linked NC</th><th>Linked Audit</th>
            <th>Effectiveness</th><th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in filteredIssues" :key="c.id" class="hover:bg-slate-50/70 cursor-pointer" @click="openDetail(c)">
            <td class="font-mono text-[11px] font-semibold text-slate-500 max-w-[100px] truncate" :title="c.id">{{ c.id?.slice(0,8) }}…</td>
            <td class="max-w-[200px]">
              <div class="text-[13px] font-semibold truncate">{{ c.title }}</div>
              <div class="text-[11px] text-slate-400 truncate">{{ c.description }}</div>
            </td>
            <td>
              <span class="cbadge" :style="{ background: stageStyle(c.stage).bg, color: stageStyle(c.stage).color }">
                {{ stageLabel(c.stage) }}
              </span>
            </td>
            <td>
              <span class="cbadge"
                :class="{
                  'bg-red-100 text-red-700': c.priority==='high',
                  'bg-amber-100 text-amber-700': c.priority==='medium',
                  'bg-emerald-100 text-emerald-700': c.priority==='low',
                }">{{ (c.priority||'medium').toUpperCase() }}</span>
            </td>
            <td class="text-[12.5px]">{{ c.assigned_to || '—' }}</td>
            <td class="text-[12.5px]" :class="isOverdue(c)?'text-red-600 font-semibold':''">{{ c.due_date || '—' }}</td>
            <td>
              <span v-if="c.nc_id" class="font-mono text-[11px] text-blue-600" :title="c.nc_id">{{ c.nc_id?.slice(0,8) }}…</span>
              <span v-else class="text-slate-300">—</span>
            </td>
            <td>
              <span v-if="c.audit_id" class="text-[11.5px] text-purple-600 max-w-[90px] truncate inline-block" :title="c.audit_id">{{ auditTitle(c.audit_id) }}</span>
              <span v-else class="text-slate-300">—</span>
            </td>
            <td>
              <div v-if="c.effectiveness_rating" class="flex gap-px">
                <span v-for="i in 5" :key="i" class="text-[12px]"
                  :class="i<=c.effectiveness_rating?'text-amber-400':'text-slate-200'">★</span>
              </div>
              <span v-else class="text-slate-300 text-[12px]">—</span>
            </td>
            <td class="text-right" @click.stop>
              <button class="text-blue-600 text-[12.5px] hover:underline mr-2" @click="openDetail(c)">Open</button>
              <button class="text-slate-400 text-[12.5px] hover:text-red-500" @click="deleteIssue(c)">✕</button>
            </td>
          </tr>
          <tr v-if="filteredIssues.length===0">
            <td colspan="10" class="text-center py-10 text-slate-400">No CAPA issues found.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         MODAL: CREATE CAPA
    ══════════════════════════════════════════════════════════ -->
    <QmsModal v-model="showCreate" title="New CAPA Issue" :max-width="640">
      <div class="max-h-[70vh] overflow-y-auto space-y-4 pr-1">

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="cl">Title <span class="text-red-500">*</span></label>
            <input v-model="form.title" class="qms-input" placeholder="Brief title of the CAPA issue" />
          </div>
          <div>
            <label class="cl">Priority</label>
            <select v-model="form.priority" class="qms-select w-full">
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div>
          <label class="cl">Description</label>
          <textarea v-model="form.description" class="qms-input resize-none" rows="2" placeholder="Describe the issue..." />
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="cl">Stage</label>
            <select v-model="form.stage" class="qms-select w-full">
              <option value="investigation">Investigation</option>
              <option value="root_cause">Root Cause</option>
              <option value="corrective_action">Corrective Action</option>
              <option value="verification">Verification</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div>
            <label class="cl">Due Date</label>
            <input v-model="form.due_date" type="date" class="qms-input" />
          </div>
          <div>
            <label class="cl">Target Close</label>
            <input v-model="form.target_close_date" type="date" class="qms-input" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="cl">Assigned To</label>
            <input v-model="form.assigned_to" class="qms-input" placeholder="e.g. John Doe / QA Team" />
          </div>
          <div>
            <label class="cl">Owner / Department</label>
            <input v-model="form.owner_name" class="qms-input" placeholder="e.g. Production Manager" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="cl">Linked NC</label>
            <select v-model="form.nc_id" class="qms-select w-full">
              <option value="">— None —</option>
              <option v-for="nc in nonConformances" :key="nc.id" :value="nc.id">
                {{ nc.id?.slice(0,8) }}… — {{ nc.category }}
              </option>
            </select>
          </div>
          <div>
            <label class="cl">Linked Audit</label>
            <select v-model="form.audit_id" class="qms-select w-full">
              <option value="">— None —</option>
              <option v-for="a in audits" :key="a.id" :value="String(a.id)">{{ a.title }}</option>
            </select>
          </div>
        </div>

        <div v-if="form.audit_id">
          <label class="cl">Audit Finding Reference</label>
          <input v-model="form.audit_finding" class="qms-input" placeholder="e.g. Finding #3 — Temperature records incomplete" />
        </div>

        <div v-if="createError" class="text-[12.5px] text-red-600 bg-red-50 px-3 py-2.5 rounded-lg border border-red-200">
          {{ createError }}
        </div>
      </div>

      <template #footer>
        <button class="btn-outline" @click="showCreate=false">Cancel</button>
        <button class="btn-primary" :disabled="creating" @click.prevent="handleCreate">
          {{ creating ? 'Creating...' : 'Create CAPA' }}
        </button>
      </template>
    </QmsModal>

    <!-- ══════════════════════════════════════════════════════════
         MODAL: CAPA DETAIL
    ══════════════════════════════════════════════════════════ -->
    <QmsModal v-if="selected" v-model="showDetail" title="" :max-width="860">
      <template #title>
        <div class="flex items-center gap-2 min-w-0 flex-1 pr-4">
          <span class="font-mono text-[11px] text-slate-400 shrink-0" :title="selected.id">{{ selected.id?.slice(0,8) }}…</span>
          <span class="font-bold text-[14.5px] text-slate-800 truncate">{{ selected.title }}</span>
          <span class="cbadge ml-auto shrink-0"
            :class="{
              'bg-red-100 text-red-700': selected.priority==='high',
              'bg-amber-100 text-amber-700': selected.priority==='medium',
              'bg-emerald-100 text-emerald-700': selected.priority==='low',
            }">{{ (selected.priority||'medium').toUpperCase() }}</span>
          <span v-if="isOverdue(selected)" class="cbadge bg-red-100 text-red-700 shrink-0">OVERDUE</span>
          <span v-if="selected.escalated"  class="cbadge bg-orange-100 text-orange-700 shrink-0">ESCALATED</span>
        </div>
      </template>

      <!-- Tab bar — horizontally scrollable -->
      <div class="flex gap-0 mb-4 border-b border-slate-200 overflow-x-auto no-scrollbar">
        <button v-for="t in detailTabs" :key="t.value"
          class="px-3 py-2 text-[12px] font-medium border-b-2 -mb-px whitespace-nowrap transition-colors shrink-0"
          :class="detailTab===t.value ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'"
          @click="detailTab=t.value">{{ t.label }}</button>
      </div>

      <!-- Scrollable tab body -->
      <div class="max-h-[60vh] overflow-y-auto pr-1 space-y-4">

        <!-- ── OVERVIEW ── -->
        <template v-if="detailTab==='overview'">
          <!-- Traceability bar -->
          <div v-if="detailForm.nc_id || detailForm.audit_id"
            class="flex flex-wrap gap-2 p-3 bg-blue-50 border border-blue-200 rounded-xl text-[12.5px] items-center">
            <span class="font-semibold text-blue-700">🔗 Linked:</span>
            <span v-if="detailForm.nc_id" class="cbadge bg-blue-100 text-blue-700">NC: {{ detailForm.nc_id?.slice(0,8) }}…</span>
            <span v-if="detailForm.audit_id" class="cbadge bg-purple-100 text-purple-700">{{ auditTitle(detailForm.audit_id) }}</span>
            <span v-if="detailForm.audit_finding" class="text-slate-500 italic text-[12px]">"{{ detailForm.audit_finding }}"</span>
          </div>

          <!-- Stage pills -->
          <div class="flex rounded-lg overflow-hidden border border-slate-200">
            <button v-for="col in kanbanCols" :key="col.stage"
              class="flex-1 py-2 text-[11.5px] font-semibold transition-colors border-r last:border-r-0 border-slate-200"
              :style="selected.stage===col.stage ? { background: col.accent, color: '#fff', borderColor: col.accent } : {}"
              :class="selected.stage!==col.stage ? 'text-slate-500 hover:bg-slate-50' : ''"
              @click="handleMove(selected.id, col.stage)">{{ col.short }}</button>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="cl">Assigned To</label>
              <input v-model="detailForm.assigned_to" class="qms-input" placeholder="Name or team" />
            </div>
            <div>
              <label class="cl">Due Date</label>
              <input v-model="detailForm.due_date" type="date" class="qms-input" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="cl">Root Cause</label>
              <textarea v-model="detailForm.root_cause" class="qms-input resize-none" rows="3" placeholder="Describe the root cause..." />
            </div>
            <div>
              <label class="cl">Corrective Action</label>
              <textarea v-model="detailForm.corrective_action" class="qms-input resize-none" rows="3" placeholder="Actions taken to fix the issue..." />
            </div>
          </div>

          <div>
            <label class="cl">Preventive Action</label>
            <textarea v-model="detailForm.preventive_action" class="qms-input resize-none" rows="2" placeholder="How will you prevent recurrence?" />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="cl">Linked NC</label>
              <select v-model="detailForm.nc_id" class="qms-select w-full">
                <option value="">— None —</option>
                <option v-for="nc in nonConformances" :key="nc.id" :value="nc.id">
                  {{ nc.id?.slice(0,8) }}… — {{ nc.category }}
                </option>
              </select>
            </div>
            <div>
              <label class="cl">Linked Audit</label>
              <select v-model="detailForm.audit_id" class="qms-select w-full">
                <option value="">— None —</option>
                <option v-for="a in audits" :key="a.id" :value="String(a.id)">{{ a.title }}</option>
              </select>
            </div>
          </div>

          <div v-if="detailForm.audit_id">
            <label class="cl">Audit Finding</label>
            <input v-model="detailForm.audit_finding" class="qms-input" placeholder="Specific finding reference..." />
          </div>
        </template>

        <!-- ── ACTION ITEMS ── -->
        <template v-else-if="detailTab==='actions'">
          <div class="flex items-center justify-between">
            <span class="text-[13px] font-semibold text-slate-700">
              Action Items
              <span class="ml-2 text-[11px] font-normal text-slate-400">
                {{ actionItems.filter(a=>a.status==='completed').length }}/{{ actionItems.length }} completed
              </span>
            </span>
            <button class="btn-primary text-[12px]" @click="addActionRow">+ Add</button>
          </div>

          <div v-if="actionItems.length" class="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full bg-emerald-500 rounded-full transition-all" :style="{ width: actionProgress + '%' }"></div>
          </div>

          <div v-for="(a, i) in actionItems" :key="i"
            class="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div class="flex gap-2 items-start">
              <input v-model="a.title" class="qms-input flex-1 text-[12.5px]" placeholder="Action item description..." />
              <select v-model="a.status" class="qms-select w-32 text-[12px] shrink-0"
                :class="{
                  'bg-emerald-50 border-emerald-300 text-emerald-700': a.status==='completed',
                  'bg-amber-50 border-amber-300 text-amber-700': a.status==='in_progress',
                  'bg-red-50 border-red-300 text-red-700': a.status==='overdue',
                }">
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="overdue">Overdue</option>
              </select>
              <button class="text-slate-300 hover:text-red-500 shrink-0 pt-1.5" @click="actionItems.splice(i,1)">✕</button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[10.5px] text-slate-400 uppercase tracking-wider">Assigned To</label>
                <input v-model="a.assigned_to" class="qms-input text-[12px]" placeholder="Name" />
              </div>
              <div>
                <label class="text-[10.5px] text-slate-400 uppercase tracking-wider">Due Date</label>
                <input v-model="a.due_date" type="date" class="qms-input text-[12px]" />
              </div>
            </div>
          </div>
          <p v-if="!actionItems.length" class="text-[12.5px] text-slate-400 text-center py-6">No action items yet.</p>
        </template>

        <!-- ── EVIDENCE ── -->
        <template v-else-if="detailTab==='evidence'">
          <div class="grid grid-cols-2 gap-5">
            <div class="p-4 border-2 border-dashed rounded-xl space-y-3 transition-colors"
              :class="detailForm.before_evidence_name ? 'border-blue-300 bg-blue-50' : 'border-slate-300'">
              <div class="flex items-center gap-2">
                <span class="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-[11px] font-bold">B</span>
                <span class="text-[13px] font-semibold text-slate-700">Before Evidence</span>
              </div>
              <p class="text-[12px] text-slate-500">Evidence of the issue before corrective action.</p>
              <div v-if="detailForm.before_evidence_name"
                class="flex items-center gap-2 p-2 bg-white rounded-lg border border-blue-200">
                <span class="text-[15px]">📄</span>
                <span class="text-[12.5px] text-blue-700 font-medium truncate flex-1">{{ detailForm.before_evidence_name }}</span>
                <button class="text-slate-400 hover:text-red-500" @click="detailForm.before_evidence_name=''; detailForm.before_evidence_url=''">✕</button>
              </div>
              <label class="block cursor-pointer">
                <span class="btn-outline text-[12px]">📎 Attach Before File</span>
                <input type="file" class="hidden" @change="handleBeforeFile" accept="image/*,.pdf,.doc,.docx,.xlsx" />
              </label>
            </div>
            <div class="p-4 border-2 border-dashed rounded-xl space-y-3 transition-colors"
              :class="detailForm.after_evidence_name ? 'border-emerald-300 bg-emerald-50' : 'border-slate-300'">
              <div class="flex items-center gap-2">
                <span class="w-7 h-7 rounded-full bg-emerald-200 flex items-center justify-center text-[11px] font-bold text-emerald-700">A</span>
                <span class="text-[13px] font-semibold text-slate-700">After Evidence</span>
              </div>
              <p class="text-[12px] text-slate-500">Evidence demonstrating the issue has been resolved.</p>
              <div v-if="detailForm.after_evidence_name"
                class="flex items-center gap-2 p-2 bg-white rounded-lg border border-emerald-200">
                <span class="text-[15px]">📄</span>
                <span class="text-[12.5px] text-emerald-700 font-medium truncate flex-1">{{ detailForm.after_evidence_name }}</span>
                <button class="text-slate-400 hover:text-red-500" @click="detailForm.after_evidence_name=''; detailForm.after_evidence_url=''">✕</button>
              </div>
              <label class="block cursor-pointer">
                <span class="btn-outline text-[12px]">📎 Attach After File</span>
                <input type="file" class="hidden" @change="handleAfterFile" accept="image/*,.pdf,.doc,.docx,.xlsx" />
              </label>
            </div>
          </div>
        </template>

        <!-- ── EFFECTIVENESS ── -->
        <template v-else-if="detailTab==='effectiveness'">
          <div class="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[12.5px] text-amber-800">
            Complete after implementation. Requires verifier sign-off.
          </div>
          <div>
            <label class="cl">Effectiveness Rating</label>
            <div class="flex gap-2 mt-1 items-center">
              <button v-for="i in 5" :key="i"
                class="w-10 h-10 rounded-lg border-2 text-[18px] transition-all"
                :class="detailForm.effectiveness_rating===i
                  ? 'border-amber-400 bg-amber-50 scale-110 text-amber-400'
                  : 'border-slate-200 text-slate-300 hover:border-amber-300 hover:text-amber-300'"
                @click="detailForm.effectiveness_rating=i">★</button>
              <span v-if="detailForm.effectiveness_rating" class="text-[12.5px] text-slate-600 ml-1">
                {{ effectivenessLabels[detailForm.effectiveness_rating-1] }}
              </span>
            </div>
          </div>
          <div>
            <label class="cl">Verification Notes</label>
            <textarea v-model="detailForm.effectiveness_notes" class="qms-input resize-none" rows="4"
              placeholder="What measurable improvements were observed?" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="cl">Verified By</label>
              <input v-model="detailForm.effectiveness_verified_by" class="qms-input" placeholder="Full name of verifier" />
            </div>
            <div class="flex items-end">
              <button class="btn-primary w-full"
                :disabled="!detailForm.effectiveness_rating || !detailForm.effectiveness_verified_by"
                @click="saveEffectiveness">✓ Save Verification</button>
            </div>
          </div>
          <div v-if="selected.effectiveness_verified_at"
            class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[12.5px] text-emerald-700">
            ✓ Verified by <strong>{{ selected.effectiveness_verified_by }}</strong>
            on {{ new Date(selected.effectiveness_verified_at).toLocaleDateString() }}
          </div>
        </template>

        <!-- ── CLOSE & APPROVE ── -->
        <template v-else-if="detailTab==='closure'">
          <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
            <p class="text-[13px] font-semibold text-slate-700 mb-1">Closure Checklist</p>
            <div v-for="check in closureChecklist" :key="check.key" class="flex items-center gap-2.5 text-[12.5px]">
              <span :class="check.met?'text-emerald-500':'text-slate-300'" class="text-[16px]">{{ check.met?'✓':'○' }}</span>
              <span :class="check.met?'text-slate-700':'text-slate-400'">{{ check.label }}</span>
            </div>
          </div>
          <div v-if="selected.stage!=='closed'">
            <label class="cl">Approval Signature (Full Name)</label>
            <input v-model="approvalName" class="qms-input" placeholder="Type your full name as digital signature..." />
          </div>
          <div v-if="selected.approval_name"
            class="p-3 bg-blue-50 border border-blue-200 rounded-xl text-[12.5px] text-blue-700">
            ✍️ Approved by <strong>{{ selected.approval_name }}</strong>
            on {{ selected.approval_date ? new Date(selected.approval_date).toLocaleString() : '—' }}
          </div>
          <div v-if="selected.stage==='closed'"
            class="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-[13px] text-emerald-700 font-semibold text-center">
            ✅ CLOSED — {{ selected.closed_date }}
          </div>
          <div v-else class="flex gap-3">
            <button class="btn-outline flex-1 text-[13px]"
              :class="selected.escalated ? 'opacity-50 cursor-not-allowed' : 'text-orange-600 border-orange-300'"
              :disabled="selected.escalated" @click="handleEscalate">
              {{ selected.escalated ? '⚠ Already Escalated' : '⚠ Escalate' }}
            </button>
            <button class="btn-primary flex-1 text-[13px]"
              :class="(!allClosurePrereqsMet || !approvalName) ? 'opacity-50 cursor-not-allowed bg-emerald-600 hover:bg-emerald-600' : 'bg-emerald-600 hover:bg-emerald-700'"
              :disabled="!allClosurePrereqsMet || !approvalName" @click="handleAutoClose">
              ✓ Approve &amp; Close CAPA
            </button>
          </div>
          <p v-if="!allClosurePrereqsMet" class="text-[11.5px] text-amber-600">Complete all checklist items before closing.</p>
        </template>

        <!-- ── REMINDERS ── -->
        <template v-else-if="detailTab==='reminders'">
          <div class="flex items-center justify-between">
            <span class="text-[13px] font-semibold text-slate-700">Due Date Reminders</span>
            <button class="btn-primary text-[12px]" @click="addReminderRow">+ Add</button>
          </div>
          <div v-for="(r, i) in reminders" :key="i"
            class="flex gap-3 items-center p-3 bg-slate-50 rounded-xl border border-slate-200">
            <input v-model="r.remind_at" type="date" class="qms-input text-[12.5px] w-36 shrink-0" />
            <input v-model="r.message" class="qms-input text-[12.5px] flex-1" placeholder="Reminder message..." />
            <span class="text-[11px] px-2 py-0.5 rounded-full shrink-0"
              :class="r.sent?'bg-emerald-100 text-emerald-700':'bg-slate-100 text-slate-500'">
              {{ r.sent ? 'Sent' : 'Pending' }}
            </span>
            <button class="text-slate-300 hover:text-red-500 shrink-0" @click="reminders.splice(i,1)">✕</button>
          </div>
          <p v-if="!reminders.length" class="text-[12.5px] text-slate-400 text-center py-4">No reminders set.</p>
        </template>

        <!-- ── ACTIVITY LOG ── -->
        <template v-else-if="detailTab==='log'">
          <div v-for="entry in activityLog" :key="entry.id"
            class="flex gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/60">
            <div class="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-[9px] font-bold text-white shrink-0">
              {{ (entry.actor||'SYS').slice(0,3).toUpperCase() }}
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[12.5px] font-semibold text-slate-700">{{ entry.action }}</span>
                <span class="text-[11px] text-slate-400 shrink-0">{{ new Date(entry.created_at).toLocaleString() }}</span>
              </div>
              <p v-if="entry.detail" class="text-[12px] text-slate-500 mt-0.5">{{ entry.detail }}</p>
            </div>
          </div>
          <p v-if="!activityLog.length" class="text-[12.5px] text-slate-400 text-center py-6">No activity yet.</p>
        </template>

      </div><!-- /scrollable body -->

      <div v-if="saveDetailError"
        class="mt-3 text-[12.5px] text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">
        {{ saveDetailError }}
      </div>

      <template #footer>
        <button class="btn-outline" @click="showDetail=false">Close</button>
        <button v-if="!['log','closure','effectiveness'].includes(detailTab)"
          class="btn-primary" :disabled="savingDetail" @click.prevent="handleSaveDetail">
          {{ savingDetail ? 'Saving…' : 'Save Changes' }}
        </button>
      </template>
    </QmsModal>

    <!-- TOAST -->
    <div v-if="toast.show"
      class="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-[13px] font-medium pointer-events-none"
      :class="toast.type==='success'?'bg-emerald-600 text-white':'bg-red-600 text-white'">
      {{ toast.message }}
    </div>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'CAPA Management — QMS Pro' })
const supabase = useSupabaseClient() as any

// ─── CONSTANTS ──────────────────────────────────────────────────────────────
const kanbanCols = [
  { stage:'investigation',     label:'Investigation',     short:'Invest.',  bg:'#eff6ff', accent:'#3b82f6' },
  { stage:'root_cause',        label:'Root Cause',        short:'Root',     bg:'#fdf4ff', accent:'#8b5cf6' },
  { stage:'corrective_action', label:'Corrective Action', short:'Correc.',  bg:'#fffbeb', accent:'#f59e0b' },
  { stage:'verification',      label:'Verification',      short:'Verify',   bg:'#f0fdf4', accent:'#10b981' },
  { stage:'closed',            label:'Closed',            short:'Closed',   bg:'#f8f9fc', accent:'#64748b' },
]
const stageMap: Record<string, { bg: string; color: string }> = {
  investigation:     { bg:'#eff6ff', color:'#3b82f6' },
  root_cause:        { bg:'#fdf4ff', color:'#8b5cf6' },
  corrective_action: { bg:'#fffbeb', color:'#f59e0b' },
  verification:      { bg:'#f0fdf4', color:'#10b981' },
  closed:            { bg:'#f1f5f9', color:'#64748b' },
}
const stageLabelMap: Record<string, string> = {
  investigation:'Investigation', root_cause:'Root Cause',
  corrective_action:'Corrective Action', verification:'Verification', closed:'Closed',
}
const detailTabs = [
  { label:'Overview',        value:'overview'      },
  { label:'Action Items',    value:'actions'       },
  { label:'Evidence',        value:'evidence'      },
  { label:'Effectiveness',   value:'effectiveness' },
  { label:'Close & Approve', value:'closure'       },
  { label:'Reminders',       value:'reminders'     },
  { label:'Activity Log',    value:'log'           },
]
const effectivenessLabels = [
  'Ineffective', 'Partially effective', 'Effective', 'Very effective', 'Fully effective',
]

// ─── STATE ──────────────────────────────────────────────────────────────────
const activeView      = ref<'kanban'|'list'>('kanban')
const loading         = ref(false)
const allIssues       = ref<any[]>([])
const nonConformances = ref<any[]>([])
const audits          = ref<any[]>([])

const search       = ref('')
const fPriority    = ref('')
const fStage       = ref('')
const fOverdueOnly = ref(false)
const fEscalated   = ref(false)

const toast = reactive({ show: false, message: '', type: 'success' as 'success' | 'error' })
function showToast(msg: string, type: 'success' | 'error' = 'success') {
  Object.assign(toast, { show: true, message: msg, type })
  setTimeout(() => { toast.show = false }, 3500)
}

const today = new Date().toISOString().split('T')[0]

// ─── COMPUTED ───────────────────────────────────────────────────────────────
const stageCounts = computed(() => {
  const m: Record<string, number> = {}
  for (const c of allIssues.value) m[c.stage] = (m[c.stage] || 0) + 1
  return m
})
const overdueCount = computed(() => allIssues.value.filter(c => isOverdue(c)).length)
const filteredIssues = computed(() => {
  let r = allIssues.value
  if (search.value) {
    const s = search.value.toLowerCase()
    r = r.filter(c =>
      c.id?.toLowerCase().includes(s) || c.title?.toLowerCase().includes(s) ||
      c.description?.toLowerCase().includes(s) || c.assigned_to?.toLowerCase().includes(s) ||
      c.nc_id?.toLowerCase().includes(s)
    )
  }
  if (fPriority.value)    r = r.filter(c => c.priority === fPriority.value)
  if (fStage.value)       r = r.filter(c => c.stage    === fStage.value)
  if (fOverdueOnly.value) r = r.filter(c => isOverdue(c))
  if (fEscalated.value)   r = r.filter(c => c.escalated)
  return r
})

function issuesByStage(stage: string) { return filteredIssues.value.filter(c => c.stage === stage) }
function isOverdue(c: any) { return c.due_date && c.stage !== 'closed' && c.due_date < today }
function stageStyle(s: string) { return stageMap[s] ?? { bg: '#f1f5f9', color: '#64748b' } }
function stageLabel(s: string) { return stageLabelMap[s] ?? s }
function stagesExcept(cur: string) { return kanbanCols.filter(c => c.stage !== cur).map(c => ({ stage: c.stage, short: c.short })) }
function auditTitle(id: string) { return audits.value.find(a => String(a.id) === id)?.title ?? id?.slice(0,8) + '…' }

// ─── FETCH ──────────────────────────────────────────────────────────────────
async function fetchAll() {
  loading.value = true
  try {
    const [{ data: issues }, { data: ncs }, { data: auds }] = await Promise.all([
      supabase.from('capa_issues').select('*').order('created_at', { ascending: false }),
      supabase.from('non_conformances').select('id, category, status').order('date_reported', { ascending: false }),
      supabase.from('audits').select('id, title, date, status').order('date', { ascending: false }),
    ])
    allIssues.value       = issues ?? []
    nonConformances.value = ncs    ?? []
    audits.value          = auds   ?? []
  } finally {
    loading.value = false
  }
}

// ─── CREATE ─────────────────────────────────────────────────────────────────
const showCreate  = ref(false)
const creating    = ref(false)
const createError = ref('')
const form = reactive({
  id: '', title: '', description: '', priority: 'medium', stage: 'investigation',
  due_date: '', target_close_date: '', assigned_to: '', owner_name: '',
  nc_id: '', audit_id: '', audit_finding: '',
})

function openCreate() {
  Object.assign(form, {
    id: '', title: '', description: '', priority: 'medium', stage: 'investigation',
    due_date: '', target_close_date: '', assigned_to: '', owner_name: '',
    nc_id: '', audit_id: '', audit_finding: '',
  })
  createError.value = ''
  showCreate.value  = true
}
function openCreateForStage(stage: string) { openCreate(); form.stage = stage }

async function handleCreate() {
  createError.value = ''
  if (!form.title.trim()) { createError.value = 'Title is required.'; return }
  creating.value = true
  try {
    // All text fields — NO UUID FK on assigned_to / owner_name
    const payload: any = {
      title:             form.title.trim(),
      description:       form.description       || null,
      severity:          form.priority,
      priority:          form.priority,
      stage:             form.stage,
      due_date:          form.due_date           || null,
      target_close_date: form.target_close_date  || null,
      assigned_to:       form.assigned_to        || null,
      owner_name:        form.owner_name         || null,
      nc_id:             form.nc_id              || null,
      audit_id:          form.audit_id           || null,
      audit_finding:     form.audit_finding      || null,
    }
    if (form.id.trim()) payload.id = form.id.trim()
    const { error } = await supabase.from('capa_issues').insert(payload)
    if (error) throw new Error(error.message)
    await fetchAll()
    showCreate.value = false
    showToast('CAPA issue created')
  } catch (e: any) {
    createError.value = e.message
  } finally {
    creating.value = false
  }
}

// ─── MOVE STAGE ─────────────────────────────────────────────────────────────
async function handleMove(id: string, stage: string) {
  const { error } = await supabase.from('capa_issues').update({ stage }).eq('id', id)
  if (error) { showToast(error.message, 'error'); return }
  supabase.from('capa_activity_log').insert({
    capa_id: id, action: 'Stage Changed', detail: `Moved to ${stageLabelMap[stage]}`, actor: 'User'
  }) // fire & forget
  await fetchAll()
  if (selected.value?.id === id) selected.value = allIssues.value.find(c => c.id === id) ?? selected.value
  showToast(`Moved to ${stageLabelMap[stage]}`)
}

// ─── DELETE ─────────────────────────────────────────────────────────────────
async function deleteIssue(c: any) {
  if (!confirm('Delete this CAPA? This cannot be undone.')) return
  const { error } = await supabase.from('capa_issues').delete().eq('id', c.id)
  if (error) { showToast(error.message, 'error'); return }
  await fetchAll()
  showToast('CAPA deleted')
}

// ─── DETAIL MODAL ───────────────────────────────────────────────────────────
const showDetail      = ref(false)
const selected        = ref<any>(null)
const detailTab       = ref('overview')
const savingDetail    = ref(false)
const saveDetailError = ref('')
const approvalName    = ref('')

const detailForm = reactive({
  root_cause: '', corrective_action: '', preventive_action: '',
  assigned_to: '', due_date: '',
  nc_id: '', audit_id: '', audit_finding: '',
  before_evidence_url: '', before_evidence_name: '',
  after_evidence_url: '',  after_evidence_name: '',
  effectiveness_rating: 0, effectiveness_notes: '', effectiveness_verified_by: '',
})

const actionItems = ref<any[]>([])
const activityLog = ref<any[]>([])
const reminders   = ref<any[]>([])

const actionProgress = computed(() => {
  if (!actionItems.value.length) return 0
  return Math.round(actionItems.value.filter(a => a.status === 'completed').length / actionItems.value.length * 100)
})
const closureChecklist = computed(() => [
  { key: 'rc',  label: 'Root cause identified',             met: !!detailForm.root_cause },
  { key: 'ca',  label: 'Corrective action documented',      met: !!detailForm.corrective_action },
  { key: 'ai',  label: 'All action items completed',        met: actionItems.value.length > 0 && actionItems.value.every(a => a.status === 'completed') },
  { key: 'ev',  label: 'After evidence attached',           met: !!detailForm.after_evidence_name },
  { key: 'eff', label: 'Effectiveness verified (≥3 stars)', met: (selected.value?.effectiveness_rating ?? 0) >= 3 },
])
const allClosurePrereqsMet = computed(() => closureChecklist.value.every(c => c.met))

async function openDetail(c: any) {
  selected.value        = c
  detailTab.value       = 'overview'
  approvalName.value    = ''
  saveDetailError.value = ''
  Object.assign(detailForm, {
    root_cause:                c.root_cause                ?? '',
    corrective_action:         c.corrective_action         ?? '',
    preventive_action:         c.preventive_action         ?? '',
    assigned_to:               c.assigned_to               ?? '',
    due_date:                  c.due_date                  ?? '',
    nc_id:                     c.nc_id                     ?? '',
    audit_id:                  c.audit_id                  ?? '',
    audit_finding:             c.audit_finding             ?? '',
    before_evidence_url:       c.before_evidence_url       ?? '',
    before_evidence_name:      c.before_evidence_name      ?? '',
    after_evidence_url:        c.after_evidence_url        ?? '',
    after_evidence_name:       c.after_evidence_name       ?? '',
    effectiveness_rating:      c.effectiveness_rating      ?? 0,
    effectiveness_notes:       c.effectiveness_notes       ?? '',
    effectiveness_verified_by: c.effectiveness_verified_by ?? '',
  })
  await Promise.all([loadActions(c.id), loadLog(c.id), loadReminders(c.id)])
  showDetail.value = true
}

async function loadActions(id: string) {
  const { data } = await supabase.from('capa_actions').select('*').eq('capa_id', id).order('created_at')
  actionItems.value = (data ?? []).map((a: any) => ({ ...a }))
}
async function loadLog(id: string) {
  const { data } = await supabase.from('capa_activity_log').select('*').eq('capa_id', id)
    .order('created_at', { ascending: false }).limit(50)
  activityLog.value = data ?? []
}
async function loadReminders(id: string) {
  const { data } = await supabase.from('capa_reminders').select('*').eq('capa_id', id).order('remind_at')
  reminders.value = (data ?? []).map((r: any) => ({ ...r }))
}

function addActionRow()   { actionItems.value.push({ title: '', assigned_to: '', due_date: '', status: 'open' }) }
function addReminderRow() { reminders.value.push({ remind_at: '', message: '', sent: false }) }

function handleBeforeFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  detailForm.before_evidence_name = file.name
  detailForm.before_evidence_url  = `evidence/before/${selected.value?.id}/${file.name}`
  showToast('Before file attached — save to persist')
}
function handleAfterFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  detailForm.after_evidence_name = file.name
  detailForm.after_evidence_url  = `evidence/after/${selected.value?.id}/${file.name}`
  showToast('After file attached — save to persist')
}

// ─── SAVE DETAIL ────────────────────────────────────────────────────────────
async function handleSaveDetail() {
  saveDetailError.value = ''
  savingDetail.value    = true
  try {
    const { error } = await supabase.from('capa_issues').update({
      root_cause:           detailForm.root_cause           || null,
      corrective_action:    detailForm.corrective_action    || null,
      preventive_action:    detailForm.preventive_action    || null,
      assigned_to:          detailForm.assigned_to          || null,
      due_date:             detailForm.due_date             || null,
      nc_id:                detailForm.nc_id                || null,
      audit_id:             detailForm.audit_id             || null,
      audit_finding:        detailForm.audit_finding        || null,
      before_evidence_url:  detailForm.before_evidence_url  || null,
      before_evidence_name: detailForm.before_evidence_name || null,
      after_evidence_url:   detailForm.after_evidence_url   || null,
      after_evidence_name:  detailForm.after_evidence_name  || null,
    }).eq('id', selected.value.id)
    if (error) throw new Error(error.message)

    // Upsert action items
    for (const a of actionItems.value) {
      if (!a.title?.trim()) continue
      if (a.id) {
        await supabase.from('capa_actions').update({
          title: a.title, assigned_to: a.assigned_to || null, due_date: a.due_date || null,
          status: a.status,
          completed_at: a.status === 'completed' ? (a.completed_at || new Date().toISOString()) : null,
        }).eq('id', a.id)
      } else {
        const { data: newA } = await supabase.from('capa_actions').insert({
          capa_id: selected.value.id, title: a.title,
          assigned_to: a.assigned_to || null, due_date: a.due_date || null, status: a.status,
        }).select('id').single()
        if (newA?.id) a.id = newA.id
      }
    }

    // Upsert reminders
    for (const r of reminders.value) {
      if (!r.remind_at) continue
      if (r.id) {
        await supabase.from('capa_reminders').update({ remind_at: r.remind_at, message: r.message || null }).eq('id', r.id)
      } else {
        const { data: newR } = await supabase.from('capa_reminders').insert({
          capa_id: selected.value.id, remind_at: r.remind_at, message: r.message || null,
        }).select('id').single()
        if (newR?.id) r.id = newR.id
      }
    }

    supabase.from('capa_activity_log').insert({
      capa_id: selected.value.id, action: 'Updated', detail: `Tab: ${detailTab.value}`, actor: 'User'
    }) // fire & forget

    await fetchAll()
    selected.value = allIssues.value.find(c => c.id === selected.value.id) ?? selected.value
    await loadLog(selected.value.id)
    showToast('Saved successfully')
  } catch (e: any) {
    saveDetailError.value = e.message
  } finally {
    savingDetail.value = false
  }
}

// ─── EFFECTIVENESS ──────────────────────────────────────────────────────────
async function saveEffectiveness() {
  if (!detailForm.effectiveness_rating || !detailForm.effectiveness_verified_by) return
  const { error } = await supabase.from('capa_issues').update({
    effectiveness_rating:      detailForm.effectiveness_rating,
    effectiveness_notes:       detailForm.effectiveness_notes || null,
    effectiveness_verified_by: detailForm.effectiveness_verified_by,
    effectiveness_verified_at: new Date().toISOString(),
  }).eq('id', selected.value.id)
  if (error) { showToast(error.message, 'error'); return }
  supabase.from('capa_activity_log').insert({
    capa_id: selected.value.id, action: 'Effectiveness Verified',
    detail: `${detailForm.effectiveness_rating}/5 by ${detailForm.effectiveness_verified_by}`,
    actor: detailForm.effectiveness_verified_by,
  })
  await fetchAll()
  selected.value = allIssues.value.find(c => c.id === selected.value.id) ?? selected.value
  await loadLog(selected.value.id)
  showToast('Effectiveness verified')
}

// ─── AUTO CLOSE ─────────────────────────────────────────────────────────────
async function handleAutoClose() {
  if (!approvalName.value.trim()) { showToast('Enter approval signature', 'error'); return }
  const { error } = await supabase.from('capa_issues').update({
    stage: 'closed', closed_date: today,
    approval_signature: approvalName.value, approval_name: approvalName.value,
    approval_date: new Date().toISOString(),
  }).eq('id', selected.value.id)
  if (error) { showToast(error.message, 'error'); return }
  supabase.from('capa_activity_log').insert({
    capa_id: selected.value.id, action: 'CAPA Closed',
    detail: `Approved by ${approvalName.value}`, actor: approvalName.value,
  })
  await fetchAll()
  selected.value = allIssues.value.find(c => c.id === selected.value.id) ?? selected.value
  await loadLog(selected.value.id)
  showToast(`Closed & approved by ${approvalName.value}`)
}

// ─── ESCALATE ───────────────────────────────────────────────────────────────
async function handleEscalate() {
  const { error } = await supabase.from('capa_issues').update({ escalated: true, escalation_date: today }).eq('id', selected.value.id)
  if (error) { showToast(error.message, 'error'); return }
  supabase.from('capa_activity_log').insert({
    capa_id: selected.value.id, action: 'Escalated', detail: `Escalated on ${today}`, actor: 'User'
  })
  await fetchAll()
  selected.value = allIssues.value.find(c => c.id === selected.value.id) ?? selected.value
  await loadLog(selected.value.id)
  showToast('Issue escalated')
}

onMounted(async () => {
  await fetchAll()
  const srcId = sessionStorage.getItem('capa_filter_source_id')
  const srcName = sessionStorage.getItem('capa_filter_source_name')
  if (srcId) {
    search.value = srcName || srcId
    sessionStorage.removeItem('capa_filter_source_id')
    sessionStorage.removeItem('capa_filter_source_name')
  }
})
</script>

<style scoped>
.cl     { @apply block text-[12.5px] font-medium text-slate-600 mb-1.5; }
.cbadge { @apply inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold; }
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>