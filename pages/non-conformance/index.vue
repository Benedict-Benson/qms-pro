<template>
  <div>
    <!-- ═══════════════ HEADER ═══════════════ -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Non-Conformance Management</h1>
        <p class="page-subtitle">Investigation, root cause analysis, containment & CAPA integration</p>
      </div>
      <div class="flex gap-2">
        <button class="btn-outline text-[13px]" @click="exportCSV">⬇ Export CSV</button>
        <button class="btn-primary" @click="openCreate">+ Report NC</button>
      </div>
    </div>

    <!-- ═══════════════ STATS ═══════════════ -->
    <div class="grid grid-cols-5 gap-4 mb-6">
      <StatCard label="Open Issues"         :value="String(stats.open)"                         color="red"    />
      <StatCard label="Investigating"       :value="String(stats.investigating)"                 color="orange" />
      <StatCard label="Resolved This Month" :value="String(stats.resolvedMonth)"                 color="green"  />
      <StatCard label="Critical"            :value="String(stats.critical)"                      color="red"    />
      <StatCard label="Total NC Cost"       :value="'KSh ' + stats.totalCost.toLocaleString()"  color="blue"   />
    </div>

    <!-- ═══════════════ TABS ═══════════════ -->
    <div class="flex gap-1 mb-5 border-b border-slate-200">
      <button
        v-for="tab in tabs" :key="tab.value"
        class="px-4 py-2.5 text-[13px] font-medium border-b-2 -mb-px transition-colors"
        :class="activeTab===tab.value ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'"
        @click="activeTab=tab.value"
      >{{ tab.label }}</button>
    </div>

    <!-- ═══════════════ TAB: NC LIST ═══════════════ -->
    <div v-if="activeTab==='list'" class="card">

      <!-- Toolbar -->
      <div class="flex items-center justify-between mb-3 flex-wrap gap-3">
        <h3 class="card-title mb-0">Non-Conformances ({{ filtered.length }})</h3>
        <div class="flex gap-2 flex-wrap items-center">
          <div class="relative">
            <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input v-model="search" class="qms-input pl-8 w-44 text-[13px]" placeholder="Search..." />
          </div>
          <select v-model="fSeverity" class="qms-select text-[13px]">
            <option value="">All severities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select v-model="fStatus" class="qms-select text-[13px]">
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
          <select v-model="fCategory" class="qms-select text-[13px]">
            <option value="">All categories</option>
            <option v-for="c in categoryOptions" :key="c">{{ c }}</option>
          </select>
        </div>
      </div>

      <!-- Visual Calendar Date Range Picker -->
      <div class="mb-4">
        <div class="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer select-none"
          @click="showCalendar=!showCalendar">
          <svg class="w-4 h-4 text-blue-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <span class="text-[12.5px] font-medium text-slate-600">Filter by Date:</span>
          <span v-if="dateFrom || dateTo" class="text-[12.5px] font-semibold text-blue-700">
            {{ dateFrom || '...' }} → {{ dateTo || 'today' }}
            <span class="ml-2 text-[11px] font-normal text-blue-500">({{ filtered.length }} result{{ filtered.length!==1?'s':'' }})</span>
          </span>
          <span v-else class="text-[12.5px] text-slate-400">Click to pick a date range</span>
          <div class="ml-auto flex gap-2 items-center">
            <button v-if="dateFrom||dateTo" class="text-[11px] text-red-500 hover:text-red-700 px-2 py-0.5 rounded hover:bg-red-50 font-medium" @click.stop="clearDateRange">✕ Clear</button>
            <span class="text-slate-400 text-[12px]">{{ showCalendar ? '▲' : '▼' }}</span>
          </div>
        </div>

        <!-- Quick presets + dual calendar -->
        <div v-if="showCalendar" class="mt-1 border border-slate-200 rounded-xl bg-white shadow-lg z-20 p-4">
          <!-- Quick presets -->
          <div class="flex gap-2 flex-wrap mb-4 pb-3 border-b border-slate-100">
            <span class="text-[11px] font-medium text-slate-400 uppercase tracking-wider self-center mr-1">Quick:</span>
            <button v-for="p in datePresets" :key="p.label"
              class="px-2.5 py-1 text-[11.5px] font-medium rounded-lg border transition-colors"
              :class="activePreset===p.label ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-400 hover:text-blue-600'"
              @click="applyPreset(p)">{{ p.label }}</button>
          </div>

          <!-- Dual month calendars -->
          <div class="flex gap-6">
            <div v-for="cal in [calLeft, calRight]" :key="cal.key" class="flex-1 min-w-0">
              <!-- Month nav -->
              <div class="flex items-center justify-between mb-3">
                <button class="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 text-[13px]" @click="prevMonth(cal)">‹</button>
                <span class="text-[13px] font-bold text-slate-700">{{ cal.monthName }} {{ cal.year }}</span>
                <button class="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 text-[13px]" @click="nextMonth(cal)">›</button>
              </div>
              <!-- Day headers -->
              <div class="grid grid-cols-7 mb-1">
                <div v-for="d in ['Su','Mo','Tu','We','Th','Fr','Sa']" :key="d"
                  class="text-center text-[10px] font-semibold text-slate-400 py-1">{{ d }}</div>
              </div>
              <!-- Day cells -->
              <div class="grid grid-cols-7 gap-y-0.5">
                <div v-for="cell in cal.cells" :key="cell.key"
                  class="text-center text-[12px] py-1 rounded-lg cursor-pointer transition-all select-none"
                  :class="getDayClass(cell)"
                  @click="cell.date && onDayClick(cell.date)"
                  @mouseenter="cell.date && onDayHover(cell.date)">
                  {{ cell.day || '' }}
                </div>
              </div>
            </div>
          </div>

          <!-- Selected range display -->
          <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <div class="flex items-center gap-4 text-[12.5px]">
              <div>
                <span class="text-slate-400">From: </span>
                <span class="font-semibold text-slate-700">{{ dateFrom || '—' }}</span>
              </div>
              <span class="text-slate-300">→</span>
              <div>
                <span class="text-slate-400">To: </span>
                <span class="font-semibold text-slate-700">{{ dateTo || '—' }}</span>
              </div>
              <span v-if="dateFrom && dateTo" class="text-blue-600 font-medium">
                {{ daysBetween }} day{{ daysBetween!==1?'s':'' }}
              </span>
            </div>
            <button class="btn-primary text-[12px] py-1.5 px-4" @click="showCalendar=false">✓ Apply</button>
          </div>
        </div>
      </div>

      <div v-if="loading" class="py-10 text-center text-slate-400">Loading...</div>
      <div v-else-if="filtered.length===0" class="py-14 text-center">
        <svg class="w-12 h-12 mx-auto text-slate-300 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2v-4M9 21H5a2 2 0 0 1-2-2v-4m0 0h18"/></svg>
        <p class="text-slate-500 font-semibold mb-1">No non-conformances found</p>
        <p v-if="dateFrom || dateTo" class="text-slate-400 text-[13px] mb-3">No NCs reported between {{ dateFrom || '—' }} and {{ dateTo || 'today' }}</p>
        <button class="btn-primary text-[13px]" @click="openCreate">+ Report NC</button>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="qms-table">
          <thead>
            <tr>
              <th>NC ID</th><th>Category</th><th>Product / Batch</th>
              <th>Severity</th><th>Status</th><th>Root Cause</th>
              <th>Total Cost</th><th>Recurrence</th><th>CAPA</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="nc in filtered" :key="nc.id" class="hover:bg-slate-50/70">
              <td class="font-mono text-[12px] font-semibold text-slate-700">{{ nc.id }}</td>
              <td class="text-[13px] max-w-[120px] truncate" :title="nc.category">{{ nc.category }}</td>
              <td>
                <div class="text-[12.5px] font-semibold">{{ nc.product ?? '—' }}</div>
                <div class="font-mono text-[11px] text-slate-400">{{ nc.batch_id ?? '' }}</div>
              </td>
              <td>
                <span class="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold"
                  :class="{
                    'bg-red-100 text-red-700':        nc.severity==='high',
                    'bg-amber-100 text-amber-700':    nc.severity==='medium',
                    'bg-emerald-100 text-emerald-700':nc.severity==='low',
                  }">{{ nc.severity?.toUpperCase() }}</span>
              </td>
              <td>
                <select class="qms-select text-[12px] py-1 min-w-[110px]" :value="nc.status"
                  @change="updateStatus(nc, ($event.target as HTMLSelectElement).value)">
                  <option value="open">Open</option>
                  <option value="investigating">Investigating</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </td>
              <td class="text-[12px] text-slate-500 max-w-[110px] truncate" :title="nc.root_cause_category">
                {{ nc.root_cause_category ?? '—' }}
              </td>
              <td class="font-mono text-[12.5px]">
                <span :class="ncTotalCost(nc)>0 ? 'text-red-600 font-semibold' : 'text-slate-400'">
                  {{ ncTotalCost(nc)>0 ? 'KSh '+ncTotalCost(nc).toLocaleString() : '—' }}
                </span>
              </td>
              <td class="text-center">
                <span class="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold"
                  :class="recurrenceCount(nc.category)>1 ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'">
                  {{ recurrenceCount(nc.category) }}x
                </span>
              </td>
              <td>
                <span v-if="nc.capa_id" class="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[11px] font-semibold">✓ Linked</span>
                <button v-else class="text-[12px] text-blue-600 hover:underline whitespace-nowrap" @click="createCAPA(nc)">+ Create CAPA</button>
              </td>
              <td class="text-right">
                <div class="flex items-center justify-end gap-1.5 whitespace-nowrap">
                  <button class="text-blue-600 text-[12px] hover:underline font-medium" @click="openInvestigate(nc)">Investigate</button>
                  <span class="text-slate-200">|</span>
                  <button class="text-emerald-600 text-[12px] hover:underline font-medium" @click="openSingleEmail(nc)">✉ Email</button>
                  <span class="text-slate-200">|</span>
                  <button class="text-slate-500 text-[12px] hover:underline" @click="generatePDF(nc)">PDF</button>
                  <span class="text-slate-200">|</span>
                  <button class="text-slate-400 text-[12px] hover:text-red-500" @click="deleteNC(nc)">✕</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ═══════════════ TAB: COST ANALYSIS ═══════════════ -->
    <div v-else-if="activeTab==='costs'" class="space-y-5">
      <div class="card">
        <h3 class="card-title">NC Cost Analysis (KSh)</h3>
        <div class="grid grid-cols-4 gap-4 mb-6">
          <div class="bg-red-50 border border-red-200 rounded-xl p-4">
            <p class="text-[11px] text-red-500 uppercase tracking-wider font-semibold mb-1">Rework</p>
            <p class="text-[24px] font-black text-red-700">KSh {{ costTotals.rework.toLocaleString() }}</p>
          </div>
          <div class="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <p class="text-[11px] text-amber-500 uppercase tracking-wider font-semibold mb-1">Waste</p>
            <p class="text-[24px] font-black text-amber-700">KSh {{ costTotals.waste.toLocaleString() }}</p>
          </div>
          <div class="bg-orange-50 border border-orange-200 rounded-xl p-4">
            <p class="text-[11px] text-orange-500 uppercase tracking-wider font-semibold mb-1">Downtime</p>
            <p class="text-[24px] font-black text-orange-700">KSh {{ costTotals.downtime.toLocaleString() }}</p>
          </div>
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p class="text-[11px] text-slate-500 uppercase tracking-wider font-semibold mb-1">Other</p>
            <p class="text-[24px] font-black text-slate-700">KSh {{ costTotals.other.toLocaleString() }}</p>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="qms-table">
            <thead><tr><th>NC ID</th><th>Category</th><th>Rework</th><th>Waste</th><th>Downtime</th><th>Other</th><th>Total</th></tr></thead>
            <tbody>
              <tr v-for="nc in allNCs.filter(n => ncTotalCost(n) > 0)" :key="nc.id" class="hover:bg-slate-50/70">
                <td class="font-mono text-[12.5px] font-semibold">{{ nc.id }}</td>
                <td class="text-[13px]">{{ nc.category }}</td>
                <td class="font-mono text-[12.5px]">KSh {{ (nc.cost_rework||0).toLocaleString() }}</td>
                <td class="font-mono text-[12.5px]">KSh {{ (nc.cost_waste||0).toLocaleString() }}</td>
                <td class="font-mono text-[12.5px]">KSh {{ (nc.cost_downtime||0).toLocaleString() }}</td>
                <td class="font-mono text-[12.5px]">KSh {{ (nc.cost_other||0).toLocaleString() }}</td>
                <td class="font-mono text-[12.5px] font-bold text-red-600">KSh {{ ncTotalCost(nc).toLocaleString() }}</td>
              </tr>
              <tr v-if="allNCs.filter(n=>ncTotalCost(n)>0).length===0">
                <td colspan="7" class="text-center py-8 text-slate-400">No cost data yet. Add costs in the investigation modal.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ═══════════════ TAB: RECURRENCE ═══════════════ -->
    <div v-else-if="activeTab==='recurrence'" class="card">
      <h3 class="card-title">Recurrence Analysis by Category</h3>
      <div class="overflow-x-auto">
        <table class="qms-table">
          <thead><tr><th>Category</th><th>Total</th><th>Open</th><th>Resolved</th><th>Risk Level</th></tr></thead>
          <tbody>
            <tr v-for="row in recurrenceByCategory" :key="row.category" class="hover:bg-slate-50/70">
              <td class="font-semibold text-[13px]">{{ row.category }}</td>
              <td class="font-mono text-[13px]">{{ row.total }}</td>
              <td class="text-red-600 font-mono text-[13px]">{{ row.open }}</td>
              <td class="text-emerald-600 font-mono text-[13px]">{{ row.resolved }}</td>
              <td>
                <span class="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold"
                  :class="row.total>=3 ? 'bg-red-100 text-red-700' : row.total===2 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'">
                  {{ row.total>=3 ? 'HIGH RISK' : row.total===2 ? 'WATCH' : 'LOW' }}
                </span>
              </td>
            </tr>
            <tr v-if="recurrenceByCategory.length===0"><td colspan="5" class="text-center py-8 text-slate-400">No data yet.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ═══════════════ MODAL: REPORT NC ═══════════════ -->
    <QmsModal v-model="showCreate" title="Report Non-Conformance" :max-width="580">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="nc-label">NC ID <span class="text-slate-400 font-normal">(auto if blank)</span></label>
            <input v-model="cf.id" class="qms-input font-mono" placeholder="e.g. NC-2024-046" />
          </div>
          <div>
            <label class="nc-label">Batch ID</label>
            <input v-model="cf.batch_id" class="qms-input font-mono" placeholder="e.g. B-2350" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="nc-label">Product</label>
            <input v-model="cf.product" class="qms-input" placeholder="e.g. Whole Milk" />
          </div>
          <div>
            <label class="nc-label">Category <span class="text-red-500">*</span></label>
            <select v-model="cf.category" class="qms-select w-full">
              <option value="">— Select —</option>
              <option v-for="c in categoryOptions" :key="c">{{ c }}</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-4">
          <div>
            <label class="nc-label">Severity <span class="text-red-500">*</span></label>
            <select v-model="cf.severity" class="qms-select w-full">
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div>
            <label class="nc-label">Date Reported</label>
            <input v-model="cf.date_reported" type="date" class="qms-input" />
          </div>
          <div>
            <label class="nc-label">Due Date</label>
            <input v-model="cf.due_date" type="date" class="qms-input" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="nc-label">Detected By</label>
            <input v-model="cf.detected_by" class="qms-input" placeholder="Any name or role" />
          </div>
          <div>
            <label class="nc-label">Assigned To</label>
            <input v-model="cf.assigned_to" class="qms-input" placeholder="Any name or role" />
          </div>
        </div>
        <div>
          <label class="nc-label">Description <span class="text-red-500">*</span></label>
          <textarea v-model="cf.description" class="qms-input resize-none" rows="3" placeholder="Describe the non-conformance..." />
        </div>
        <div v-if="createError" class="text-[12.5px] text-red-600 bg-red-50 px-3 py-2.5 rounded-lg border border-red-200">{{ createError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreate=false">Cancel</button>
        <button class="btn-primary" :disabled="creating" @click.prevent="handleCreate">
          {{ creating ? 'Submitting...' : 'Report Non-Conformance' }}
        </button>
      </template>
    </QmsModal>

    <!-- ═══════════════ MODAL: INVESTIGATION ═══════════════ -->
    <QmsModal v-if="selected" v-model="showInvestigate" title="Investigation Workspace" :max-width="740">
      <div class="flex items-center gap-3 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl mb-4 text-[12.5px]">
        <span class="font-mono font-bold text-slate-700">{{ selected.id }}</span>
        <span class="text-slate-400">|</span>
        <span class="text-slate-600">{{ selected.category }}</span>
        <span class="text-slate-400">|</span>
        <span class="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold"
          :class="{
            'bg-red-100 text-red-700':        selected.severity==='high',
            'bg-amber-100 text-amber-700':    selected.severity==='medium',
            'bg-emerald-100 text-emerald-700':selected.severity==='low',
          }">{{ selected.severity?.toUpperCase() }}</span>
      </div>

      <div class="flex gap-1 mb-5 border-b border-slate-200">
        <button v-for="st in investigateTabs" :key="st.value"
          class="px-3 py-2 text-[12.5px] font-medium border-b-2 -mb-px transition-colors"
          :class="invTab===st.value ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'"
          @click="invTab=st.value">{{ st.label }}</button>
      </div>

      <!-- 5-WHY -->
      <div v-if="invTab==='5why'" class="space-y-3">
        <div class="p-3 bg-slate-50 rounded-xl text-[12.5px] text-slate-600 border border-slate-200">
          <strong>Problem:</strong> {{ selected.description }}
        </div>
        <div v-for="i in 5" :key="i" class="flex gap-3 items-start">
          <div class="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[12px] font-bold shrink-0 mt-1">{{ i }}</div>
          <div class="flex-1">
            <label class="nc-label">Why {{ i }}?</label>
            <input v-model="(inv as any)[`why${i}`]" class="qms-input" :placeholder="whyPlaceholders[i-1]" />
          </div>
        </div>
      </div>

      <!-- FISHBONE -->
      <div v-else-if="invTab==='fishbone'" class="space-y-3">
        <p class="text-[12.5px] text-slate-500 mb-1">Ishikawa — enter contributing factors per category</p>
        <div class="grid grid-cols-2 gap-3">
          <div v-for="bone in fishbones" :key="bone.key">
            <label class="nc-label">{{ bone.label }}</label>
            <textarea v-model="(inv as any)[bone.key]" class="qms-input resize-none text-[12.5px]" rows="2" :placeholder="bone.placeholder" />
          </div>
        </div>
      </div>

      <!-- ROOT CAUSE -->
      <div v-else-if="invTab==='rootcause'" class="space-y-4">
        <div>
          <label class="nc-label">Root Cause Category</label>
          <select v-model="inv.root_cause_category" class="qms-select w-full">
            <option value="">— Select —</option>
            <option v-for="rc in rootCauseCategories" :key="rc">{{ rc }}</option>
          </select>
        </div>
        <div>
          <label class="nc-label">Root Cause Detail</label>
          <textarea v-model="inv.root_cause_detail" class="qms-input resize-none" rows="4" placeholder="Describe the confirmed root cause..." />
        </div>
        <div>
          <label class="nc-label">Additional Notes</label>
          <textarea v-model="inv.notes" class="qms-input resize-none" rows="2" placeholder="Any other observations..." />
        </div>
      </div>

      <!-- CONTAINMENT -->
      <div v-else-if="invTab==='containment'" class="space-y-4">
        <div class="flex items-center justify-between">
          <h4 class="text-[13px] font-semibold text-slate-700">Containment Actions</h4>
          <button class="btn-primary text-[12px]" @click="addContainmentRow">+ Add Action</button>
        </div>
        <div class="space-y-2.5">
          <div v-for="(a, i) in containmentActions" :key="i" class="flex gap-2 items-start p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div class="flex-1 grid grid-cols-3 gap-2">
              <div class="col-span-3">
                <input v-model="a.action" class="qms-input text-[12.5px]" placeholder="Containment action description..." />
              </div>
              <input v-model="a.assigned_to" class="qms-input text-[12.5px]" placeholder="Assigned to" />
              <input v-model="a.due_date" type="date" class="qms-input text-[12.5px]" />
              <select v-model="a.status" class="qms-select text-[12.5px]">
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <button class="text-slate-400 hover:text-red-500 mt-1 shrink-0" @click="containmentActions.splice(i,1)">✕</button>
          </div>
          <p v-if="containmentActions.length===0" class="text-[12.5px] text-slate-400 text-center py-4">No containment actions yet.</p>
        </div>
      </div>

      <!-- COST -->
      <div v-else-if="invTab==='cost'" class="space-y-4">
        <p class="text-[12.5px] text-slate-500">Estimate the financial impact in Kenyan Shillings (KSh).</p>
        <div class="grid grid-cols-2 gap-4">
          <div><label class="nc-label">Rework Cost (KSh)</label><input v-model="inv.cost_rework" type="number" min="0" step="1" class="qms-input" placeholder="0" /></div>
          <div><label class="nc-label">Waste / Scrap Cost (KSh)</label><input v-model="inv.cost_waste" type="number" min="0" step="1" class="qms-input" placeholder="0" /></div>
          <div><label class="nc-label">Downtime Cost (KSh)</label><input v-model="inv.cost_downtime" type="number" min="0" step="1" class="qms-input" placeholder="0" /></div>
          <div><label class="nc-label">Other Cost (KSh)</label><input v-model="inv.cost_other" type="number" min="0" step="1" class="qms-input" placeholder="0" /></div>
        </div>
        <div class="flex items-center justify-between px-4 py-3 bg-red-50 border border-red-200 rounded-xl">
          <span class="text-[13px] font-semibold text-red-700">Total Estimated Cost</span>
          <span class="text-[20px] font-black text-red-700">
            KSh {{ (
              parseFloat(String(inv.cost_rework||0)) +
              parseFloat(String(inv.cost_waste||0)) +
              parseFloat(String(inv.cost_downtime||0)) +
              parseFloat(String(inv.cost_other||0))
            ).toLocaleString() }}
          </span>
        </div>
      </div>

      <div v-if="saveInvError" class="mt-4 text-[12.5px] text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ saveInvError }}</div>
      <template #footer>
        <button class="btn-outline" @click="showInvestigate=false">Cancel</button>
        <button class="btn-primary" :disabled="savingInv" @click.prevent="handleSaveInvestigation">
          {{ savingInv ? 'Saving...' : 'Save Investigation' }}
        </button>
      </template>
    </QmsModal>

    <!-- ═══════════════════════════════════════════
         MODAL: EMAIL SINGLE NC (Real Gmail Send)
    ═══════════════════════════════════════════ -->
    <QmsModal v-if="emailNC" v-model="showSingleEmail" title="Email NC Report" :max-width="540">
      <div class="space-y-3 max-h-[70vh] overflow-y-auto pr-1">

        <!-- NC summary card -->
        <div class="flex items-start justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
          <div>
            <p class="font-mono font-bold text-[13px] text-slate-700">{{ emailNC.id }}</p>
            <p class="text-[12.5px] text-slate-500 mt-0.5">{{ emailNC.category }} — {{ emailNC.product ?? 'No product' }}</p>
            <p class="text-[11.5px] text-slate-400 mt-0.5">
              Batch: {{ emailNC.batch_id ?? '—' }} · Reported: {{ emailNC.date_reported }}
              <span v-if="emailNC.due_date"> · Due: {{ emailNC.due_date }}</span>
            </p>
          </div>
          <span class="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ml-2"
            :class="{
              'bg-red-100 text-red-700':        emailNC.severity==='high',
              'bg-amber-100 text-amber-700':    emailNC.severity==='medium',
              'bg-emerald-100 text-emerald-700':emailNC.severity==='low',
            }">{{ emailNC.severity?.toUpperCase() }}</span>
        </div>

        <!-- Form fields -->
        <div>
          <label class="nc-label">Send To <span class="text-red-500">*</span></label>
          <input v-model="sEmail.to" type="email" class="qms-input" placeholder="qa-team@company.com" />
        </div>
        <div>
          <label class="nc-label">CC <span class="text-slate-400 font-normal">(optional)</span></label>
          <input v-model="sEmail.cc" class="qms-input" placeholder="manager@company.com" />
        </div>
        <div>
          <label class="nc-label">Subject</label>
          <input v-model="sEmail.subject" class="qms-input" />
        </div>
        <div>
          <label class="nc-label">Priority</label>
          <select v-model="sEmail.priority" class="qms-select w-full">
            <option value="normal">Normal</option>
            <option value="urgent">🔴 Urgent — Immediate Action Required</option>
            <option value="fyi">ℹ️ FYI Only — No Action Required</option>
          </select>
        </div>
        <div>
          <label class="nc-label">Additional Message <span class="text-slate-400 font-normal">(optional)</span></label>
          <textarea v-model="sEmail.message" class="qms-input resize-none" rows="3" placeholder="Add context, deadlines, or instructions..." />
        </div>

        <!-- What's included -->
        <div class="p-3 bg-blue-50 border border-blue-200 rounded-xl text-[12.5px] text-blue-700 space-y-1">
          <p class="font-semibold mb-1">✉ Email will include:</p>
          <p>✓ Full NC details (ID, category, severity, batch, product, dates)</p>
          <p>✓ Description of the non-conformance</p>
          <p v-if="emailNC.root_cause_category">✓ Root cause: {{ emailNC.root_cause_category }}</p>
          <p v-if="emailNC.why1">✓ 5-Why analysis</p>
          <p v-if="ncTotalCost(emailNC) > 0">✓ Cost estimate: KSh {{ ncTotalCost(emailNC).toLocaleString() }}</p>
          <p v-if="emailNC.assigned_to">✓ Assigned to: {{ emailNC.assigned_to }}</p>
        </div>

        <!-- Status messages -->
        <div v-if="emailSending" class="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-xl text-[12.5px] text-blue-700">
          <svg class="w-4 h-4 animate-spin shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10" stroke-opacity=".25"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
          Sending via Gmail... please wait
        </div>
        <div v-else-if="emailSent" class="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[12.5px] text-emerald-700 font-semibold">
          ✓ Email sent successfully to {{ sEmail.to }}
        </div>
        <div v-if="sEmailError" class="p-3 text-[12.5px] text-red-600 bg-red-50 rounded-lg border border-red-200">
          ⚠ {{ sEmailError }}
        </div>
      </div>

      <template #footer>
        <button class="btn-outline" @click="showSingleEmail=false; emailSent=false">
          {{ emailSent ? 'Close' : 'Cancel' }}
        </button>
        <button v-if="!emailSent" class="btn-primary" :disabled="emailSending" @click.prevent="sendEmailViaGmail">
          {{ emailSending ? 'Sending...' : '✉ Send via Gmail' }}
        </button>
      </template>
    </QmsModal>

    <!-- TOAST -->
    <div v-if="toast.show"
      class="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-[13px] font-medium"
      :class="toast.type==='success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'">
      {{ toast.message }}
    </div>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'Non-Conformance — QMS Pro' })
const supabase = useSupabaseClient() as any

// ─── CONSTANTS ────────────────────────────────────────────────────────────
const categoryOptions = [
  'Temperature Deviation','Microbiological Failure','pH Level Out of Spec',
  'Packaging Defect','Weight Deviation','Chemical Analysis Failure',
  'Foreign Material','Labelling Error','Equipment Malfunction',
  'Supplier Non-Conformance','GMP Violation','Other',
]
const rootCauseCategories = [
  'Human Error','Equipment Failure','Raw Material Issue','Process Deviation',
  'Environmental Condition','Training Gap','Supplier Issue',
  'Design/Specification Issue','Maintenance Failure','Unknown',
]
const fishbones = [
  { key:'fishbone_manpower',    label:'Manpower (People)',   placeholder:'Training gaps, operator errors...' },
  { key:'fishbone_machine',     label:'Machine (Equipment)', placeholder:'Calibration, wear, breakdown...' },
  { key:'fishbone_material',    label:'Material (Inputs)',   placeholder:'Raw material quality, supplier...' },
  { key:'fishbone_method',      label:'Method (Process)',    placeholder:'SOP gaps, procedure deviations...' },
  { key:'fishbone_environment', label:'Environment',         placeholder:'Temperature, humidity, hygiene...' },
  { key:'fishbone_measurement', label:'Measurement',         placeholder:'Instrument error, calibration...' },
]
const whyPlaceholders = [
  'What is the direct cause?','Why did that happen?',
  'Why did that condition exist?','Why was that not prevented?',
  'What is the root cause?',
]
const tabs = [
  { label:'NC List',           value:'list'       },
  { label:'Cost Analysis',     value:'costs'      },
  { label:'Recurrence Trends', value:'recurrence' },
]
const investigateTabs = [
  { label:'5-Why Analysis', value:'5why'        },
  { label:'Fishbone',       value:'fishbone'    },
  { label:'Root Cause',     value:'rootcause'   },
  { label:'Containment',    value:'containment' },
  { label:'Cost Estimate',  value:'cost'        },
]

// ─── STATE ────────────────────────────────────────────────────────────────
const activeTab = ref('list')
const loading   = ref(false)
const allNCs    = ref<any[]>([])
const stats     = ref({ open:0, investigating:0, resolvedMonth:0, critical:0, totalCost:0 })
const today     = new Date().toISOString().split('T')[0]

// Filters
const search    = ref('')
const fSeverity = ref('')
const fStatus   = ref('')
const fCategory = ref('')
const dateFrom  = ref('')
const dateTo    = ref('')

// Toast
const toast = reactive({ show:false, message:'', type:'success' as 'success'|'error' })
function showToast(msg: string, type: 'success'|'error' = 'success') {
  toast.message = msg; toast.type = type; toast.show = true
  setTimeout(() => { toast.show = false }, 3500)
}

// ─── COMPUTED ─────────────────────────────────────────────────────────────
const filtered = computed(() => {
  let r = allNCs.value
  if (search.value) {
    const s = search.value.toLowerCase()
    r = r.filter((n:any) =>
      n.id?.toLowerCase().includes(s) ||
      n.category?.toLowerCase().includes(s) ||
      n.product?.toLowerCase().includes(s) ||
      n.batch_id?.toLowerCase().includes(s) ||
      n.description?.toLowerCase().includes(s)
    )
  }
  if (fSeverity.value) r = r.filter((n:any) => n.severity === fSeverity.value)
  if (fStatus.value)   r = r.filter((n:any) => n.status   === fStatus.value)
  if (fCategory.value) r = r.filter((n:any) => n.category === fCategory.value)
  if (dateFrom.value)  r = r.filter((n:any) => (n.date_reported ?? '') >= dateFrom.value)
  if (dateTo.value)    r = r.filter((n:any) => (n.date_reported ?? '') <= dateTo.value)
  return r
})

const costTotals = computed(() => ({
  rework:   allNCs.value.reduce((s,n) => s+(n.cost_rework   ||0),0),
  waste:    allNCs.value.reduce((s,n) => s+(n.cost_waste    ||0),0),
  downtime: allNCs.value.reduce((s,n) => s+(n.cost_downtime ||0),0),
  other:    allNCs.value.reduce((s,n) => s+(n.cost_other    ||0),0),
}))

const recurrenceByCategory = computed(() => {
  const map: Record<string,{total:number;open:number;resolved:number}> = {}
  for (const n of allNCs.value) {
    if (!n.category) continue
    if (!map[n.category]) map[n.category] = {total:0,open:0,resolved:0}
    map[n.category].total++
    if (['open','investigating'].includes(n.status)) map[n.category].open++
    else map[n.category].resolved++
  }
  return Object.entries(map).map(([category,d]) => ({category,...d})).sort((a,b)=>b.total-a.total)
})

function ncTotalCost(n: any) {
  return (n.cost_rework||0)+(n.cost_waste||0)+(n.cost_downtime||0)+(n.cost_other||0)
}
function recurrenceCount(category: string) {
  return allNCs.value.filter((n:any) => n.category === category).length
}

// ─── FETCH ────────────────────────────────────────────────────────────────
async function fetchAll() {
  loading.value = true
  const { data, error } = await supabase
    .from('non_conformances').select('*').order('date_reported', { ascending: false })
  if (error) { console.error(error.message); loading.value = false; return }
  allNCs.value = data ?? []
  calcStats()
  loading.value = false
}

function calcStats() {
  const mStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  stats.value = {
    open:          allNCs.value.filter((n:any) => n.status==='open').length,
    investigating: allNCs.value.filter((n:any) => n.status==='investigating').length,
    resolvedMonth: allNCs.value.filter((n:any) => n.status==='resolved' && (n.closed_date??n.date_reported??'')>=mStart).length,
    critical:      allNCs.value.filter((n:any) => n.severity==='high' && ['open','investigating'].includes(n.status)).length,
    totalCost:     allNCs.value.reduce((s,n) => s+ncTotalCost(n), 0),
  }
}

// ─── CREATE ───────────────────────────────────────────────────────────────
const showCreate  = ref(false)
const creating    = ref(false)
const createError = ref('')
const cf = reactive({
  id:'', batch_id:'', product:'', category:'', severity:'medium',
  description:'', date_reported:today, due_date:'', detected_by:'', assigned_to:'',
})

function openCreate() {
  Object.assign(cf, {id:'',batch_id:'',product:'',category:'',severity:'medium',description:'',date_reported:today,due_date:'',detected_by:'',assigned_to:''})
  createError.value = ''; showCreate.value = true
}

async function handleCreate() {
  createError.value = ''
  if (!cf.category)    { createError.value = 'Category is required.';    return }
  if (!cf.description) { createError.value = 'Description is required.'; return }
  creating.value = true
  try {
    const payload: any = {
      batch_id:cf.batch_id||null, product:cf.product||null,
      category:cf.category, severity:cf.severity, description:cf.description,
      date_reported:cf.date_reported||today, due_date:cf.due_date||null,
      detected_by:cf.detected_by||null, assigned_to:cf.assigned_to||null, status:'open',
    }
    if (cf.id.trim()) payload.id = cf.id.trim()
    const { error } = await supabase.from('non_conformances').insert(payload)
    if (error) throw new Error(error.message)
    await fetchAll(); showCreate.value = false; showToast('Non-conformance reported')
  } catch (e:any) { createError.value = e.message }
  finally { creating.value = false }
}

// ─── STATUS UPDATE ────────────────────────────────────────────────────────
async function updateStatus(nc: any, newStatus: string) {
  const updates: any = { status: newStatus }
  if (['resolved','closed'].includes(newStatus)) updates.closed_date = today
  const { error } = await supabase.from('non_conformances').update(updates).eq('id', nc.id)
  if (error) { showToast(error.message,'error'); return }
  await fetchAll(); showToast(`Status updated to ${newStatus}`)
}

// ─── DELETE ───────────────────────────────────────────────────────────────
async function deleteNC(nc: any) {
  if (!confirm(`Delete ${nc.id}? This cannot be undone.`)) return
  const { error } = await supabase.from('non_conformances').delete().eq('id', nc.id)
  if (error) { showToast(error.message,'error'); return }
  await fetchAll(); showToast('Deleted')
}

// ─── CREATE CAPA ──────────────────────────────────────────────────────────
async function createCAPA(nc: any) {
  if (!confirm(`Create a CAPA issue linked to ${nc.id}?`)) return
  try {
    const { data: capaData, error } = await supabase.from('capa_issues').insert({
      title:`CAPA for NC: ${nc.category} — ${nc.id}`, description:nc.description,
      stage:'investigation', priority:nc.severity==='high'?'high':nc.severity==='medium'?'medium':'low',
      due_date:nc.due_date??null,
    }).select('id').single()
    if (error) throw new Error(error.message)
    await supabase.from('non_conformances').update({capa_id:capaData.id,capa_created_at:new Date().toISOString()}).eq('id',nc.id)
    await fetchAll(); showToast(`CAPA created and linked to ${nc.id}`)
  } catch (e:any) { showToast(e.message,'error') }
}

// ─── INVESTIGATION ────────────────────────────────────────────────────────
const showInvestigate = ref(false)
const selected        = ref<any>(null)
const invTab          = ref('5why')
const savingInv       = ref(false)
const saveInvError    = ref('')
const inv = reactive({
  why1:'',why2:'',why3:'',why4:'',why5:'',
  fishbone_manpower:'',fishbone_machine:'',fishbone_material:'',
  fishbone_method:'',fishbone_environment:'',fishbone_measurement:'',
  root_cause_category:'',root_cause_detail:'',notes:'',
  cost_rework:0 as string|number, cost_waste:0 as string|number,
  cost_downtime:0 as string|number, cost_other:0 as string|number,
})
const containmentActions = ref<any[]>([])

function openInvestigate(nc: any) {
  selected.value = nc; invTab.value = '5why'; saveInvError.value = ''
  Object.assign(inv, {
    why1:nc.why1??'',why2:nc.why2??'',why3:nc.why3??'',why4:nc.why4??'',why5:nc.why5??'',
    fishbone_manpower:nc.fishbone_manpower??'',fishbone_machine:nc.fishbone_machine??'',
    fishbone_material:nc.fishbone_material??'',fishbone_method:nc.fishbone_method??'',
    fishbone_environment:nc.fishbone_environment??'',fishbone_measurement:nc.fishbone_measurement??'',
    root_cause_category:nc.root_cause_category??'',root_cause_detail:nc.root_cause_detail??'',
    notes:nc.notes??'',cost_rework:nc.cost_rework??0,cost_waste:nc.cost_waste??0,
    cost_downtime:nc.cost_downtime??0,cost_other:nc.cost_other??0,
  })
  loadContainment(nc.id); showInvestigate.value = true
}
async function loadContainment(ncId: string) {
  const { data } = await supabase.from('nc_containment_actions').select('*').eq('nc_id',ncId).order('created_at')
  containmentActions.value = data ?? []
}
function addContainmentRow() {
  containmentActions.value.push({ action:'',assigned_to:'',due_date:'',status:'open',isNew:true })
}
async function handleSaveInvestigation() {
  saveInvError.value = ''; savingInv.value = true
  try {
    const { error } = await supabase.from('non_conformances').update({
      why1:inv.why1||null,why2:inv.why2||null,why3:inv.why3||null,why4:inv.why4||null,why5:inv.why5||null,
      fishbone_manpower:inv.fishbone_manpower||null,fishbone_machine:inv.fishbone_machine||null,
      fishbone_material:inv.fishbone_material||null,fishbone_method:inv.fishbone_method||null,
      fishbone_environment:inv.fishbone_environment||null,fishbone_measurement:inv.fishbone_measurement||null,
      root_cause_category:inv.root_cause_category||null,root_cause_detail:inv.root_cause_detail||null,
      notes:inv.notes||null,
      cost_rework:parseFloat(String(inv.cost_rework||0)),cost_waste:parseFloat(String(inv.cost_waste||0)),
      cost_downtime:parseFloat(String(inv.cost_downtime||0)),cost_other:parseFloat(String(inv.cost_other||0)),
      status:'investigating',
    }).eq('id',selected.value.id)
    if (error) throw new Error(error.message)
    for (const a of containmentActions.value) {
      if (!a.action.trim()) continue
      if (a.id) await supabase.from('nc_containment_actions').update({action:a.action,assigned_to:a.assigned_to||null,due_date:a.due_date||null,status:a.status}).eq('id',a.id)
      else await supabase.from('nc_containment_actions').insert({nc_id:selected.value.id,action:a.action,assigned_to:a.assigned_to||null,due_date:a.due_date||null,status:a.status})
    }
    await fetchAll(); showInvestigate.value = false; showToast('Investigation saved')
  } catch (e:any) { saveInvError.value = e.message }
  finally { savingInv.value = false }
}

// ─── CALENDAR DATE RANGE PICKER ──────────────────────────────
const showCalendar  = ref(false)
const activePreset  = ref('')
const hoverDate     = ref('')
const pickingFrom   = ref(true)

const datePresets = [
  { label:'Today',       days:0  },
  { label:'Last 7 days', days:7  },
  { label:'Last 30 days',days:30 },
  { label:'Last 90 days',days:90 },
  { label:'This month',  days:-1 },
  { label:'This year',   days:-2 },
]

function applyPreset(p: {label:string;days:number}) {
  activePreset.value = p.label
  const now = new Date()
  if (p.days === 0) {
    dateFrom.value = today; dateTo.value = today
  } else if (p.days === -1) {
    dateFrom.value = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
    dateTo.value   = today
  } else if (p.days === -2) {
    dateFrom.value = `${now.getFullYear()}-01-01`
    dateTo.value   = today
  } else {
    const from = new Date(); from.setDate(from.getDate() - p.days)
    dateFrom.value = from.toISOString().split('T')[0]
    dateTo.value   = today
  }
  pickingFrom.value = true
}

function clearDateRange() {
  dateFrom.value = ''; dateTo.value = ''; activePreset.value = ''; hoverDate.value = ''
}

const daysBetween = computed(() => {
  if (!dateFrom.value || !dateTo.value) return 0
  return Math.round((new Date(dateTo.value).getTime() - new Date(dateFrom.value).getTime()) / 86400000) + 1
})

const calLeft  = reactive({ year: new Date().getFullYear(), month: new Date().getMonth(), key: 'left', monthName: '', cells: [] as any[] })
const calRight = reactive({
  year:  new Date().getMonth()===11 ? new Date().getFullYear()+1 : new Date().getFullYear(),
  month: new Date().getMonth()===11 ? 0 : new Date().getMonth()+1,
  key: 'right', monthName: '', cells: [] as any[]
})
const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December']

function buildCal(cal: typeof calLeft) {
  cal.monthName = monthNames[cal.month]
  const firstDay = new Date(cal.year, cal.month, 1).getDay()
  const daysInMonth = new Date(cal.year, cal.month+1, 0).getDate()
  const cells: any[] = []
  for (let i=0;i<firstDay;i++) cells.push({key:`e${i}${cal.month}`,day:'',date:null})
  for (let d=1;d<=daysInMonth;d++) {
    const mm = String(cal.month+1).padStart(2,'0')
    const dd = String(d).padStart(2,'0')
    cells.push({ key:`${cal.year}-${mm}-${dd}`, day:d, date:`${cal.year}-${mm}-${dd}` })
  }
  cal.cells = cells
}
function prevMonth(cal: typeof calLeft) {
  if (cal.month===0){cal.month=11;cal.year--}else cal.month--
  buildCal(cal)
}
function nextMonth(cal: typeof calLeft) {
  if (cal.month===11){cal.month=0;cal.year++}else cal.month++
  buildCal(cal)
}
function onDayClick(date: string) {
  activePreset.value = ''
  if (pickingFrom.value || (dateFrom.value && date < dateFrom.value)) {
    dateFrom.value = date; dateTo.value = ''; pickingFrom.value = false
  } else {
    dateTo.value = date; pickingFrom.value = true
  }
}
function onDayHover(date: string) { hoverDate.value = date }
function getDayClass(cell: any) {
  if (!cell.date) return 'invisible'
  const d = cell.date
  const from = dateFrom.value
  const to   = dateTo.value || hoverDate.value
  if (d === from) return 'bg-blue-600 text-white font-bold rounded-lg'
  if (to && d === to) return 'bg-blue-600 text-white font-bold rounded-lg'
  if (from && to && d > from && d < to) return 'bg-blue-100 text-blue-800 rounded-none'
  if (from && !dateTo.value && hoverDate.value && d > from && d <= hoverDate.value) return 'bg-blue-50 text-blue-700 rounded-none'
  if (d === today) return 'border border-blue-400 text-blue-600 font-semibold rounded-lg hover:bg-blue-50'
  return 'text-slate-600 hover:bg-slate-100 rounded-lg'
}
buildCal(calLeft); buildCal(calRight)

// ─── EMAIL SINGLE NC (Gmail via Anthropic API) ────────────────
const showSingleEmail = ref(false)
const emailNC         = ref<any>(null)
const sEmailError     = ref('')
const emailSending    = ref(false)
const emailSent       = ref(false)
const sEmail = reactive({ to:'', cc:'', subject:'', priority:'normal', message:'' })

function openSingleEmail(nc: any) {
  emailNC.value     = nc
  sEmailError.value = ''
  emailSent.value   = false
  sEmail.to         = ''
  sEmail.cc         = ''
  sEmail.subject    = `[QMS Pro] NC Report: ${nc.id} — ${nc.category} (${nc.severity?.toUpperCase()})`
  sEmail.priority   = nc.severity === 'high' ? 'urgent' : 'normal'
  sEmail.message    = ''
  showSingleEmail.value = true
}

function buildEmailBody(nc: any): string {
  const totalCost = ncTotalCost(nc)
  const urgency = sEmail.priority==='urgent' ? '⚠️ URGENT — IMMEDIATE ACTION REQUIRED\n\n'
                : sEmail.priority==='fyi'    ? 'ℹ️ FYI — No Action Required\n\n' : ''
  let body = urgency
  body += `NON-CONFORMANCE REPORT — QMS Pro\nGenerated: ${new Date().toLocaleString()}\n${'─'.repeat(50)}\n\n`
  body += `NC ID:         ${nc.id}\nCategory:      ${nc.category}\nSeverity:      ${nc.severity?.toUpperCase()}\n`
  body += `Status:        ${nc.status?.toUpperCase()}\nProduct:       ${nc.product??'—'}\nBatch ID:      ${nc.batch_id??'—'}\n`
  body += `Date Reported: ${nc.date_reported??'—'}\nDue Date:      ${nc.due_date??'—'}\n`
  body += `Detected By:   ${nc.detected_by??'—'}\nAssigned To:   ${nc.assigned_to??'—'}\n`
  body += `\n${'─'.repeat(50)}\nDESCRIPTION\n${nc.description}\n`
  if (nc.why1) {
    body += `\n${'─'.repeat(50)}\n5-WHY ROOT CAUSE ANALYSIS\n`
    for (let i=1;i<=5;i++) { if (nc[`why${i}`]) body+=`  Why ${i}: ${nc[`why${i}`]}\n` }
  }
  if (nc.root_cause_category) {
    body += `\n${'─'.repeat(50)}\nROOT CAUSE\nCategory: ${nc.root_cause_category}\n`
    if (nc.root_cause_detail) body += `Detail: ${nc.root_cause_detail}\n`
  }
  if (totalCost>0) {
    body += `\n${'─'.repeat(50)}\nCOST ESTIMATE (KSh)\n`
    body += `  Rework:   KSh ${(nc.cost_rework||0).toLocaleString()}\n  Waste:    KSh ${(nc.cost_waste||0).toLocaleString()}\n`
    body += `  Downtime: KSh ${(nc.cost_downtime||0).toLocaleString()}\n  Other:    KSh ${(nc.cost_other||0).toLocaleString()}\n`
    body += `  TOTAL:    KSh ${totalCost.toLocaleString()}\n`
  }
  if (sEmail.message) body += `\n${'─'.repeat(50)}\nSENDER NOTES\n${sEmail.message}\n`
  body += `\n${'─'.repeat(50)}\nSent from QMS Pro Quality Management System.\n`
  return body
}

async function sendEmailViaGmail() {
  sEmailError.value = ''
  if (!sEmail.to.trim()) { sEmailError.value = 'Recipient email is required.'; return }
  emailSending.value = true; emailSent.value = false

  try {
    const res = await fetch('/api/send-nc-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to:        sEmail.to.trim(),
        cc:        sEmail.cc?.trim() || '',
        subject:   sEmail.subject,
        emailBody: buildEmailBody(emailNC.value),
      }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data?.message || `Error ${res.status}`)
    emailSent.value = true
    showToast(`✓ Email sent to ${sEmail.to}`)
  } catch (e:any) {
    sEmailError.value = e.message || 'Failed to send. Check server/api/send-nc-email.post.ts exists.'
  } finally {
    emailSending.value = false
  }
}

// ─── PDF ──────────────────────────────────────────────────────────────────
function generatePDF(nc: any) {
  const totalCost = ncTotalCost(nc)
  const now = new Date().toLocaleString()
  const sc = nc.severity==='high'?'#dc2626':nc.severity==='medium'?'#d97706':'#16a34a'
  const sb = nc.severity==='high'?'#fef2f2':nc.severity==='medium'?'#fffbeb':'#f0fdf4'
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>NC – ${nc.id}</title>
<style>@page{size:A4;margin:20mm 18mm}*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:13px;color:#0f172a}
.hdr{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:14px;border-bottom:3px solid #1e40af;margin-bottom:20px}
.brand{font-size:22px;font-weight:900;color:#1e40af}.sub{font-size:11px;color:#64748b;margin-top:2px}
.badge{padding:6px 20px;border-radius:6px;font-size:18px;font-weight:900;color:${sc};background:${sb};border:2px solid ${sc}}
.sec{margin-bottom:18px}.sec-title{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#94a3b8;border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin-bottom:10px}
.grid2{display:grid;grid-template-columns:1fr 1fr;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden}
.cell{padding:8px 12px;border-bottom:1px solid #f1f5f9}.cell:nth-child(odd){border-right:1px solid #f1f5f9}
.cl{font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px}
.cv{font-size:12.5px;font-weight:600;color:#1e293b}
.box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;font-size:12.5px;color:#475569;line-height:1.6;white-space:pre-wrap;min-height:40px}
.why-row{display:flex;gap:10px;align-items:flex-start;margin-bottom:8px}
.why-num{width:26px;height:26px;border-radius:50%;background:#dbeafe;color:#1d4ed8;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;margin-top:2px}
.cost-row{display:flex;justify-content:space-between;padding:8px 12px;border-bottom:1px solid #f1f5f9}
.cost-total{display:flex;justify-content:space-between;padding:10px 12px;background:#fef2f2;border-radius:8px;font-weight:700;color:#dc2626;margin-top:8px}
.ftr{margin-top:28px;padding-top:10px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;color:#94a3b8;font-size:10px}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>
<div class="hdr"><div><div class="brand">QMS Pro</div><div class="sub">Non-Conformance Report</div><div class="sub" style="margin-top:4px;font-size:10px;color:#94a3b8">Generated: ${now}</div></div><div class="badge">${nc.severity?.toUpperCase()} SEVERITY</div></div>
<div class="sec"><div class="sec-title">NC Details</div><div class="grid2">
<div class="cell"><div class="cl">NC ID</div><div class="cv" style="font-family:monospace">${nc.id}</div></div>
<div class="cell"><div class="cl">Status</div><div class="cv">${nc.status?.toUpperCase()}</div></div>
<div class="cell"><div class="cl">Category</div><div class="cv">${nc.category}</div></div>
<div class="cell"><div class="cl">Product</div><div class="cv">${nc.product??'—'}</div></div>
<div class="cell"><div class="cl">Batch ID</div><div class="cv" style="font-family:monospace">${nc.batch_id??'—'}</div></div>
<div class="cell"><div class="cl">Date Reported</div><div class="cv">${nc.date_reported??'—'}</div></div>
<div class="cell"><div class="cl">Detected By</div><div class="cv">${nc.detected_by??'—'}</div></div>
<div class="cell"><div class="cl">Assigned To</div><div class="cv">${nc.assigned_to??'—'}</div></div>
</div></div>
<div class="sec"><div class="sec-title">Description</div><div class="box">${nc.description??'—'}</div></div>
${nc.why1?`<div class="sec"><div class="sec-title">5-Why Root Cause Analysis</div>${[1,2,3,4,5].filter(i=>nc[`why${i}`]).map(i=>`<div class="why-row"><div class="why-num">${i}</div><div><div style="font-size:10px;color:#94a3b8;margin-bottom:2px">WHY ${i}</div><div style="font-size:12.5px;color:#1e293b">${nc[`why${i}`]}</div></div></div>`).join('')}</div>`:''}
${nc.root_cause_category?`<div class="sec"><div class="sec-title">Root Cause</div><div class="grid2"><div class="cell"><div class="cl">Category</div><div class="cv">${nc.root_cause_category}</div></div><div class="cell"><div class="cl">Detail</div><div class="cv">${nc.root_cause_detail??'—'}</div></div></div></div>`:''}
${totalCost>0?`<div class="sec"><div class="sec-title">Cost Estimate</div><div style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden"><div class="cost-row"><span>Rework</span><span>KSh ${(nc.cost_rework||0).toLocaleString()}</span></div><div class="cost-row"><span>Waste</span><span>KSh ${(nc.cost_waste||0).toLocaleString()}</span></div><div class="cost-row"><span>Downtime</span><span>KSh ${(nc.cost_downtime||0).toLocaleString()}</span></div><div class="cost-row" style="border:none"><span>Other</span><span>KSh ${(nc.cost_other||0).toLocaleString()}</span></div></div><div class="cost-total"><span>Total NC Cost</span><span>KSh ${totalCost.toLocaleString()}</span></div></div>`:''}
<div class="ftr"><span>QMS Pro — Non-Conformance Management</span><span>Ref: ${nc.id} | ${now}</span></div>
<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>`
  const win = window.open('','_blank')
  if (win) { win.document.write(html); win.document.close() }
}

// ─── EXPORT CSV ───────────────────────────────────────────────────────────
function exportCSV() {
  if (!allNCs.value.length) { showToast('No data','error'); return }
  const h = ['NC ID','Category','Product','Batch','Severity','Status','Date Reported','Due Date','Root Cause Category','Total Cost (KSh)','CAPA']
  const rows = allNCs.value.map((n:any) => [
    n.id,n.category,n.product??'',n.batch_id??'',n.severity,n.status,
    n.date_reported??'',n.due_date??'',n.root_cause_category??'',ncTotalCost(n),n.capa_id?'Yes':'No',
  ].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(','))
  const blob = new Blob([[h.join(','),...rows].join('\n')],{type:'text/csv'})
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = `nc-report-${today}.csv`; a.click()
  showToast('CSV exported')
}

onMounted(fetchAll)
</script>

<style scoped>
.nc-label { @apply block text-[12.5px] font-medium text-slate-600 mb-1.5; }
</style>