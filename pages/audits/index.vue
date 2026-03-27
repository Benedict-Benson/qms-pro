<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Audit Management</h1>
        <p class="page-subtitle">Schedule, conduct, findings, corrective actions, and regulatory calendar</p>
      </div>
      <button class="btn-primary" @click="openCreate">
        <svg class="w-4 h-4 mr-1.5 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Schedule Audit
      </button>
    </div>

    <!-- Overdue alert banner -->
    <div v-if="overdueAudits.length" class="mb-4 flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
      <svg class="w-5 h-5 text-red-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      <span class="text-[13px] text-red-700 font-medium">{{ overdueAudits.length }} overdue audit{{ overdueAudits.length > 1 ? 's' : '' }}: {{ overdueAudits.map((a) => a.title).join(', ') }}</span>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-4 gap-4 mb-6">
      <div class="card text-center py-5">
        <div class="text-[28px] font-bold text-blue-600">{{ stats.upcoming }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Upcoming Audits</div>
        <div class="text-[11.5px] text-slate-400 mt-0.5">next 90 days</div>
      </div>
      <div class="card text-center py-5">
        <div class="text-[28px] font-bold" :class="stats.critical > 0 ? 'text-red-500' : 'text-amber-500'">{{ stats.openFindings }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Open Findings</div>
        <div class="text-[11.5px] mt-0.5" :class="stats.critical > 0 ? 'text-red-500 font-semibold' : 'text-slate-400'">
          {{ stats.critical > 0 ? stats.critical + ' critical' : 'None critical' }}
        </div>
      </div>
      <div class="card text-center py-5 cursor-pointer hover:border-blue-200 transition-colors" @click="activeTab = 'compliance'">
        <div class="text-[28px] font-bold" :class="stats.complianceNum >= 80 ? 'text-emerald-600' : stats.complianceNum >= 60 ? 'text-amber-500' : 'text-red-500'">
          {{ stats.complianceRate }}
        </div>
        <div class="text-[12.5px] text-slate-500 mt-1">Compliance Rate</div>
        <div class="text-[11.5px] text-slate-400 mt-0.5">{{ stats.assessed }} items assessed</div>
      </div>
      <div class="card text-center py-5">
        <div class="text-[28px] font-bold text-blue-600">{{ stats.thisYear }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Audits This Year</div>
        <div class="text-[11.5px] text-slate-400 mt-0.5">{{ stats.completed }} completed</div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="flex gap-1 p-1 bg-slate-100 rounded-xl mb-5 w-fit flex-wrap">
      <button v-for="t in tabs" :key="t.value"
        class="px-4 py-2 rounded-lg text-[13px] font-medium transition-all"
        :class="activeTab === t.value ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
        @click="activeTab = t.value">
        {{ t.label }}
        <span v-if="t.badge" class="ml-1.5 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{{ t.badge }}</span>
      </button>
    </div>

    <!-- SCHEDULE TAB -->
    <div v-if="activeTab === 'schedule'">
      <div v-if="loading" class="card py-10 text-center text-slate-400">Loading audits...</div>
      <div v-else-if="!audits.length" class="card py-12 text-center text-slate-400">No audits scheduled yet. Click + Schedule Audit to create one.</div>
      <div v-else class="space-y-4">
        <div v-for="audit in audits" :key="audit.id" class="card hover:border-blue-200 transition-colors"
          :class="isOverdue(audit) ? 'border-red-200 bg-red-50/20' : ''">
          <div class="flex items-start justify-between mb-4">
            <div>
              <div class="flex items-center gap-2.5 mb-1 flex-wrap">
                <span class="text-[15px] font-bold text-slate-800">{{ audit.title }}</span>
                <span :class="typeColor(audit.type)" class="text-[11px] font-bold px-2 py-0.5 rounded-full uppercase">{{ audit.type }}</span>
                <span :class="statusColor(audit.status)" class="text-[11px] font-bold px-2 py-0.5 rounded-full">{{ statusLabel(audit.status) }}</span>
                <span v-if="audit.regulatory_std" class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">{{ audit.regulatory_std }}</span>
                <span v-if="isOverdue(audit)" class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">OVERDUE</span>
              </div>
              <div class="text-[12px] text-slate-400 font-mono">{{ audit.id }}</div>
            </div>
            <div class="flex gap-2 shrink-0 flex-wrap">
              <button class="btn-outline text-[12.5px] py-1.5 px-3" @click="openAuditDetail(audit)">
                {{ audit.status === 'in_progress' ? 'Continue Audit' : 'View Details' }}
              </button>
              <button class="btn-outline text-[12.5px] py-1.5 px-3" @click="openReport(audit)">Report</button>
            </div>
          </div>
          <div class="grid grid-cols-4 gap-4">
            <div>
              <div class="text-[11px] text-slate-400 uppercase tracking-wide">Date</div>
              <div class="text-[13px] font-semibold text-slate-700 mt-0.5" :class="isOverdue(audit) ? 'text-red-600' : ''">{{ audit.date }}</div>
            </div>
            <div>
              <div class="text-[11px] text-slate-400 uppercase tracking-wide">Duration</div>
              <div class="text-[13px] font-semibold text-slate-700 mt-0.5">{{ audit.duration_days }} day{{ audit.duration_days !== 1 ? 's' : '' }}</div>
            </div>
            <div>
              <div class="text-[11px] text-slate-400 uppercase tracking-wide">Lead Auditor</div>
              <div class="text-[13px] font-semibold text-slate-700 mt-0.5">{{ audit.lead_auditor ?? 'TBC' }}</div>
            </div>
            <div>
              <div class="text-[11px] text-slate-400 uppercase tracking-wide">Findings</div>
              <div class="text-[13px] font-semibold mt-0.5" :class="(audit.finding_count ?? 0) > 0 ? 'text-red-600' : 'text-emerald-600'">
                {{ audit.finding_count ?? 0 }} finding{{ (audit.finding_count ?? 0) !== 1 ? 's' : '' }}
              </div>
            </div>
          </div>
          <div v-if="audit.areas?.length" class="flex gap-1.5 flex-wrap mt-3">
            <span v-for="area in audit.areas" :key="area" class="bg-slate-100 border border-slate-200 rounded-full px-2.5 py-0.5 text-[11.5px] text-slate-500">{{ area }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- FINDINGS TAB -->
    <div v-else-if="activeTab === 'findings'">
      <div class="card">
        <div class="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 class="card-title mb-0">Audit Findings</h3>
          <div class="flex gap-2 flex-wrap">
            <select v-model="findingFilter" class="qms-input text-[12.5px] py-1.5 w-36">
              <option value="">All Severity</option>
              <option value="critical">Critical</option>
              <option value="major">Major</option>
              <option value="minor">Minor</option>
              <option value="observation">Observation</option>
            </select>
            <select v-model="findingStatusFilter" class="qms-input text-[12.5px] py-1.5 w-36">
              <option value="">All Status</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="closed">Closed</option>
            </select>
            <button class="btn-primary text-[12.5px] py-1.5 px-3" @click="openAddFinding(null)">+ Add Finding</button>
          </div>
        </div>
        <div v-if="loadingFindings" class="py-10 text-center text-slate-400 text-[13px]">Loading findings...</div>
        <div v-else class="space-y-3">
          <div v-for="f in filteredFindings" :key="f.id"
            class="border rounded-xl p-4 hover:border-blue-200 transition-colors"
            :class="{
              'border-l-4 border-l-red-500 border-slate-200': f.severity === 'critical',
              'border-l-4 border-l-amber-500 border-slate-200': f.severity === 'major',
              'border-l-4 border-l-blue-400 border-slate-200': f.severity === 'minor',
              'border-l-4 border-l-slate-300 border-slate-200': f.severity === 'observation',
            }">
            <div class="flex items-start justify-between gap-4">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1 flex-wrap">
                  <span :class="severityColor(f.severity)" class="text-[10.5px] font-bold px-2 py-0.5 rounded-full uppercase">{{ f.severity }}</span>
                  <span :class="statusColor(f.status)" class="text-[10.5px] font-bold px-2 py-0.5 rounded-full">{{ statusLabel(f.status) }}</span>
                  <span class="text-[11px] text-slate-400 font-mono">{{ f.audit_id }}</span>
                  <span v-if="f.capa_id" class="text-[11px] bg-purple-100 text-purple-700 font-semibold px-2 py-0.5 rounded-full">CAPA: {{ f.capa_id }}</span>
                </div>
                <div class="text-[13.5px] font-semibold text-slate-800">{{ f.title }}</div>
                <div class="text-[12.5px] text-slate-500 mt-0.5">{{ f.description }}</div>
                <div class="flex items-center gap-4 mt-2 text-[12px] text-slate-400 flex-wrap">
                  <span v-if="f.assigned_name">Assigned: <span class="text-slate-600 font-medium">{{ f.assigned_name }}</span></span>
                  <span v-if="f.due_date">Due: <span :class="isPastDue(f.due_date) ? 'text-red-600 font-semibold' : 'text-slate-600'">{{ f.due_date }}</span></span>
                </div>
                <div v-if="f.corrective_action" class="mt-2 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 text-[12px] text-blue-700">
                  <span class="font-semibold">CA:</span> {{ f.corrective_action }}
                </div>
                <!-- Photo evidence -->
                <div v-if="f.evidence_path" class="mt-2 flex items-center gap-1.5 text-[11.5px] text-emerald-600">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                  Photo evidence attached
                </div>
              </div>
              <div class="flex flex-col gap-1.5 shrink-0">
                <button class="btn-outline text-[12px] py-1 px-3" @click="openAddFinding(f)">Edit</button>
                <button v-if="f.status !== 'closed'" class="text-[12px] py-1 px-3 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors" @click="closeFinding(f)">Close</button>
                <button v-if="!f.capa_id" class="text-[12px] py-1 px-3 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition-colors" @click="createCAPAFromFinding(f)">→ CAPA</button>
              </div>
            </div>
          </div>
          <div v-if="!filteredFindings.length" class="py-10 text-center text-slate-400 text-[13px]">No findings match your filters.</div>
        </div>
      </div>
    </div>

    <!-- CHECKLIST BUILDER TAB -->
    <div v-else-if="activeTab === 'checklist'">
      <div class="card">
        <div class="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 class="card-title mb-0">Audit Checklist Templates</h3>
          <div class="flex gap-2">
            <select v-model="checklistFilter" class="qms-input text-[12.5px] py-1.5 w-40">
              <option value="">All Standards</option>
              <option value="ISO22000">ISO 22000</option>
              <option value="HACCP">HACCP</option>
              <option value="GMP">GMP</option>
              <option value="FDA">FDA</option>
            </select>
            <button class="btn-primary text-[12.5px] py-1.5 px-3" @click="showAddTemplate = true">+ Add Item</button>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="qms-table">
            <thead><tr><th>Category</th><th>Standard</th><th>Clause</th><th>Checklist Item</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="t in filteredTemplates" :key="t.id">
                <td><span class="bg-slate-100 text-slate-600 text-[11.5px] font-medium px-2 py-0.5 rounded-full">{{ t.category }}</span></td>
                <td><span :class="standardColor(t.standard)" class="text-[11px] font-bold px-2 py-0.5 rounded-full">{{ t.standard }}</span></td>
                <td class="font-mono text-[12px] text-slate-500">{{ t.clause ?? '-' }}</td>
                <td class="text-[13px]">{{ t.name }}</td>
                <td><button class="text-red-500 text-[12px] hover:underline" @click="deleteTemplate(t)">Remove</button></td>
              </tr>
              <tr v-if="!filteredTemplates.length"><td colspan="5" class="text-center text-slate-400 py-8 text-[13px]">No templates found</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- REGULATORY CALENDAR TAB -->
    <div v-else-if="activeTab === 'calendar'">
      <div class="card">
        <div class="flex items-center justify-between mb-5">
          <h3 class="card-title mb-0">Regulatory Audit Calendar</h3>
          <button class="btn-outline text-[12.5px] py-1.5 px-3" @click="showAddCalendar = true">+ Add Event</button>
        </div>
        <div v-if="loadingCalendar" class="py-10 text-center text-slate-400 text-[13px]">Loading...</div>
        <div v-else class="space-y-3">
          <div v-for="event in calendarEvents" :key="event.id"
            class="flex items-center gap-4 p-4 border rounded-xl hover:border-blue-200 transition-colors"
            :class="isDueSoon(event.due_date) ? 'border-amber-200 bg-amber-50/30' : isPastDue(event.due_date) ? 'border-red-200 bg-red-50/30' : 'border-slate-200'">
            <div class="w-14 h-14 rounded-xl flex flex-col items-center justify-center shrink-0 font-bold"
              :class="isPastDue(event.due_date) ? 'bg-red-100 text-red-700' : isDueSoon(event.due_date) ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'">
              <div class="text-[11px]">{{ new Date(event.due_date).toLocaleString('en',{month:'short'}) }}</div>
              <div class="text-[18px] leading-tight">{{ new Date(event.due_date).getDate() }}</div>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-0.5 flex-wrap">
                <span class="text-[14px] font-semibold text-slate-800">{{ event.title }}</span>
                <span :class="standardColor(event.standard)" class="text-[10.5px] font-bold px-2 py-0.5 rounded-full">{{ event.standard }}</span>
                <span v-if="event.frequency" class="text-[10.5px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{{ event.frequency }}</span>
              </div>
              <div class="text-[12px] text-slate-500">{{ event.description }}</div>
            </div>
            <div class="shrink-0 text-right">
              <div v-if="isPastDue(event.due_date)" class="text-[12px] text-red-600 font-semibold">Overdue</div>
              <div v-else-if="isDueSoon(event.due_date)" class="text-[12px] text-amber-600 font-semibold">Due Soon</div>
              <div class="text-[11.5px] text-slate-400 mt-0.5">{{ daysUntil(event.due_date) }}</div>
            </div>
          </div>
          <div v-if="!calendarEvents.length" class="py-10 text-center text-slate-400 text-[13px]">No calendar events found.</div>
        </div>
      </div>
    </div>

    <!-- COMPLIANCE CHART TAB -->
    <div v-else-if="activeTab === 'compliance'">
      <div class="grid grid-cols-3 gap-4 mb-5">
        <div class="card text-center py-5">
          <div class="text-[32px] font-bold" :class="stats.complianceNum >= 80 ? 'text-emerald-600' : 'text-red-500'">{{ stats.complianceRate }}</div>
          <div class="text-[13px] text-slate-500 mt-1">Overall Compliance</div>
        </div>
        <div class="card text-center py-5">
          <div class="text-[32px] font-bold text-emerald-600">{{ stats.compliantCount }}</div>
          <div class="text-[13px] text-slate-500 mt-1">Compliant Items</div>
        </div>
        <div class="card text-center py-5">
          <div class="text-[32px] font-bold text-red-500">{{ stats.nonCompliantCount }}</div>
          <div class="text-[13px] text-slate-500 mt-1">Non-Compliant Items</div>
        </div>
      </div>
      <div class="card mb-5">
        <h3 class="card-title">Compliance by Standard</h3>
        <div class="space-y-3">
          <div v-for="std in complianceByStandard" :key="std.name">
            <div class="flex items-center justify-between mb-1">
              <div class="flex items-center gap-2">
                <span :class="standardColor(std.name)" class="text-[11px] font-bold px-2 py-0.5 rounded-full">{{ std.name }}</span>
                <span class="text-[12.5px] text-slate-600">{{ std.compliant }}/{{ std.total }} items compliant</span>
              </div>
              <span class="text-[13px] font-semibold" :class="std.rate >= 80 ? 'text-emerald-600' : 'text-red-500'">{{ std.rate }}%</span>
            </div>
            <div class="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full rounded-full transition-all" :class="std.rate >= 80 ? 'bg-emerald-500' : std.rate >= 60 ? 'bg-amber-400' : 'bg-red-500'"
                :style="`width: ${std.rate}%`"/>
            </div>
          </div>
          <div v-if="!complianceByStandard.length" class="py-8 text-center text-slate-400 text-[13px]">No checklist data yet. Open an audit and assess items to see compliance metrics.</div>
        </div>
      </div>
      <div class="card">
        <h3 class="card-title">Compliance Trend</h3>
        <div class="relative h-48">
          <canvas ref="complianceCanvas" />
        </div>
      </div>
    </div>

    <!-- AUDIT HISTORY TAB -->
    <div v-else-if="activeTab === 'history'">
      <div class="card">
        <h3 class="card-title">Audit History & Trail</h3>
        <div class="overflow-x-auto">
          <table class="qms-table">
            <thead><tr><th>Audit ID</th><th>Title</th><th>Type</th><th>Standard</th><th>Date</th><th>Status</th><th>Findings</th><th>Lead Auditor</th></tr></thead>
            <tbody>
              <tr v-for="a in allAuditsHistory" :key="a.id">
                <td class="font-mono text-[12px]">{{ a.id }}</td>
                <td class="text-[13px] font-medium">{{ a.title }}</td>
                <td><span :class="typeColor(a.type)" class="text-[11px] font-bold px-2 py-0.5 rounded-full uppercase">{{ a.type }}</span></td>
                <td><span v-if="a.regulatory_std" :class="standardColor(a.regulatory_std)" class="text-[11px] font-bold px-2 py-0.5 rounded-full">{{ a.regulatory_std }}</span><span v-else class="text-slate-400">-</span></td>
                <td class="text-[12.5px]">{{ a.date }}</td>
                <td><span :class="statusColor(a.status)" class="text-[11px] font-bold px-2 py-0.5 rounded-full">{{ statusLabel(a.status) }}</span></td>
                <td><span :class="(a.finding_count ?? 0) > 0 ? 'text-red-600 font-semibold' : 'text-emerald-600'">{{ a.finding_count ?? 0 }}</span></td>
                <td class="text-[12.5px] text-slate-500">{{ a.lead_auditor ?? 'N/A' }}</td>
              </tr>
              <tr v-if="!allAuditsHistory.length"><td colspan="8" class="text-center text-slate-400 py-8 text-[13px]">No audit history yet.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- MODAL: SCHEDULE AUDIT -->
    <QmsModal v-model="showCreate" title="Schedule New Audit" :max-width="560">
      <div class="space-y-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Audit Title *</label>
          <input v-model="form.title" class="qms-input" placeholder="e.g. ISO 22000 Internal Audit Q2" />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Type</label>
            <select v-model="form.type" class="qms-input">
              <option value="internal">Internal</option>
              <option value="external">External</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Regulatory Standard</label>
            <select v-model="form.regulatory_std" class="qms-input">
              <option value="">None</option>
              <option value="ISO22000">ISO 22000</option>
              <option value="HACCP">HACCP</option>
              <option value="GMP">GMP</option>
              <option value="FDA">FDA</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Date *</label>
            <input v-model="form.date" type="date" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Duration (days)</label>
            <input v-model="form.duration_days" type="number" min="1" class="qms-input" />
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Lead Auditor</label>
          <input v-model="form.lead_auditor" class="qms-input" placeholder="Full name of lead auditor" />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Scope</label>
          <textarea v-model="form.scope" class="qms-input resize-none" rows="2" placeholder="Describe the audit scope..." />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Areas (comma separated)</label>
          <input v-model="form.areasText" class="qms-input" placeholder="e.g. Production, Quality, Documentation" />
        </div>
        <div class="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-[12.5px] text-blue-700">
          A notification email can be sent to the lead auditor after scheduling.
        </div>
        <div v-if="createError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ createError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreate = false">Cancel</button>
        <button class="btn-primary" :disabled="creating" @click="handleCreate">
          {{ creating ? 'Scheduling...' : 'Schedule Audit' }}
        </button>
      </template>
    </QmsModal>

    <!-- MODAL: AUDIT DETAIL + CHECKLIST (mobile-friendly) -->
    <QmsModal v-if="selectedAudit" v-model="showAuditDetail" :title="selectedAudit.title" :max-width="720">
      <div class="space-y-4">
        <div class="grid grid-cols-3 gap-3">
          <div class="bg-slate-50 rounded-xl px-3 py-2.5">
            <div class="text-[11px] text-slate-400 uppercase tracking-wide">Date</div>
            <div class="text-[13px] font-semibold text-slate-700 mt-0.5" :class="isOverdue(selectedAudit) ? 'text-red-600' : ''">{{ selectedAudit.date }}</div>
          </div>
          <div class="bg-slate-50 rounded-xl px-3 py-2.5">
            <div class="text-[11px] text-slate-400 uppercase tracking-wide">Type</div>
            <div class="text-[13px] font-semibold text-slate-700 mt-0.5 capitalize">{{ selectedAudit.type }}</div>
          </div>
          <div class="bg-slate-50 rounded-xl px-3 py-2.5">
            <div class="text-[11px] text-slate-400 uppercase tracking-wide">Standard</div>
            <div class="text-[13px] font-semibold text-slate-700 mt-0.5">{{ selectedAudit.regulatory_std ?? 'N/A' }}</div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Status</label>
            <select v-model="auditEditForm.status" class="qms-input">
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Lead Auditor</label>
            <input v-model="auditEditForm.lead_auditor" class="qms-input" placeholder="Name" />
          </div>
        </div>

        <!-- E-signature for completion -->
        <div v-if="auditEditForm.status === 'completed'" class="border border-emerald-200 rounded-xl p-4 bg-emerald-50/30">
          <p class="text-[12.5px] font-semibold text-emerald-800 mb-2">Electronic Signature Required for Completion</p>
          <input v-model="auditEditForm.signature" class="qms-input" placeholder="Type your full name to sign and complete this audit" />
        </div>

        <!-- Checklist -->
        <div>
          <div class="flex items-center justify-between mb-2">
            <h4 class="text-[13px] font-semibold text-slate-700">Audit Checklist</h4>
            <div class="flex items-center gap-3">
              <div class="text-[12px] text-slate-400">
                {{ auditChecklistItems.filter((c) => c.result).length }}/{{ auditChecklistItems.length }} assessed
                <span v-if="auditChecklistItems.filter((c) => c.result === 'non_compliant').length" class="ml-2 text-red-600 font-semibold">
                  {{ auditChecklistItems.filter((c) => c.result === 'non_compliant').length }} non-compliant
                </span>
              </div>
              <!-- Mobile-style compact toggle -->
              <button class="text-[11.5px] text-blue-600 hover:underline" @click="checklistCompact = !checklistCompact">
                {{ checklistCompact ? 'Expand' : 'Compact' }}
              </button>
            </div>
          </div>

          <div v-if="!auditChecklistItems.length" class="text-center py-6 text-slate-400 text-[13px] border border-dashed border-slate-200 rounded-xl">
            <p class="mb-2">No checklist items yet.</p>
            <button class="btn-primary text-[12.5px] py-1.5 px-4" @click="loadAuditChecklist">Load from Templates</button>
          </div>

          <div v-else class="space-y-2 max-h-72 overflow-y-auto pr-1">
            <div v-for="item in auditChecklistItems" :key="item.id"
              class="border rounded-xl transition-colors"
              :class="{
                'border-emerald-200 bg-emerald-50/40': item.result === 'compliant',
                'border-red-200 bg-red-50/40': item.result === 'non_compliant',
                'border-amber-200 bg-amber-50/40': item.result === 'observation',
                'border-slate-100 bg-slate-50/30': item.result === 'na',
                'border-slate-200': !item.result,
                'p-2': checklistCompact,
                'p-3': !checklistCompact,
              }">
              <div class="flex items-center justify-between gap-3">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap" :class="checklistCompact ? '' : 'mb-1'">
                    <span v-if="item.standard" :class="standardColor(item.standard)" class="text-[10px] font-bold px-1.5 py-0.5 rounded">{{ item.standard }}</span>
                    <span v-if="item.clause && !checklistCompact" class="text-[10.5px] text-slate-400 font-mono">{{ item.clause }}</span>
                    <p class="text-[12.5px] font-medium text-slate-700" :class="checklistCompact ? 'truncate' : ''">{{ item.name }}</p>
                  </div>
                  <input v-if="!checklistCompact" v-model="item.notes" class="qms-input mt-1.5 text-[12px] py-1"
                    placeholder="Notes / evidence reference..." @change="saveChecklistItem(item)" />
                </div>
                <!-- Result buttons - large for mobile -->
                <div class="flex gap-1 shrink-0">
                  <button class="px-2 py-1 rounded-lg text-[10.5px] font-bold transition-all"
                    :class="item.result === 'compliant' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-emerald-50'"
                    @click="setItemResult(item, 'compliant')">✓</button>
                  <button class="px-2 py-1 rounded-lg text-[10.5px] font-bold transition-all"
                    :class="item.result === 'non_compliant' ? 'bg-red-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-red-50'"
                    @click="setItemResult(item, 'non_compliant')">✗</button>
                  <button class="px-2 py-1 rounded-lg text-[10.5px] font-bold transition-all"
                    :class="item.result === 'observation' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-amber-50'"
                    @click="setItemResult(item, 'observation')">!</button>
                  <button class="px-2 py-1 rounded-lg text-[10.5px] font-bold transition-all"
                    :class="item.result === 'na' ? 'bg-slate-500 text-white' : 'bg-slate-100 text-slate-500'"
                    @click="setItemResult(item, 'na')">N/A</button>
                </div>
              </div>
              <div v-if="item.result === 'non_compliant' && !checklistCompact" class="mt-2 flex items-center gap-3">
                <button class="text-[11.5px] text-red-600 hover:underline font-medium" @click="openAddFindingFromItem(item)">
                  + Raise Finding
                </button>
                <!-- Photo upload per finding -->
                <label class="flex items-center gap-1 text-[11.5px] text-blue-600 cursor-pointer hover:underline">
                  <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                  {{ item.evidence_path ? 'Photo attached' : 'Add Photo' }}
                  <input type="file" accept="image/*" class="hidden" @change="(e) => uploadChecklistPhoto(e, item)" />
                </label>
              </div>
            </div>
          </div>
        </div>

        <div v-if="selectedAudit.scope">
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1">Scope</label>
          <div class="text-[13px] text-slate-600 bg-slate-50 rounded-xl px-3 py-2.5">{{ selectedAudit.scope }}</div>
        </div>
        <div v-if="auditSaveError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ auditSaveError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showAuditDetail = false">Close</button>
        <button class="btn-primary" :disabled="savingAudit" @click="saveAudit">
          {{ savingAudit ? 'Saving...' : auditEditForm.status === 'completed' ? 'Complete & Sign' : 'Save Changes' }}
        </button>
      </template>
    </QmsModal>

    <!-- MODAL: ADD / EDIT FINDING -->
    <QmsModal v-model="showFindingModal" :title="editingFinding?.id ? 'Edit Finding' : 'Add Finding'" :max-width="580">
      <div class="space-y-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Audit *</label>
          <select v-model="findingForm.audit_id" class="qms-input">
            <option value="">Select audit...</option>
            <option v-for="a in audits" :key="a.id" :value="a.id">{{ a.id }} - {{ a.title }}</option>
          </select>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Finding Title *</label>
          <input v-model="findingForm.title" class="qms-input" placeholder="Brief description of the finding" />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Description</label>
          <textarea v-model="findingForm.description" class="qms-input resize-none" rows="3" placeholder="Detailed description of what was observed..." />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Category</label>
            <select v-model="findingForm.category" class="qms-input">
              <option>Documentation</option><option>Equipment</option><option>Personnel</option>
              <option>HACCP</option><option>Sanitation</option><option>Regulatory</option>
              <option>Traceability</option><option>Other</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Severity *</label>
            <select v-model="findingForm.severity" class="qms-input">
              <option value="critical">Critical</option>
              <option value="major">Major</option>
              <option value="minor">Minor</option>
              <option value="observation">Observation</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Assigned To</label>
            <input v-model="findingForm.assigned_name" class="qms-input" placeholder="Name of responsible person" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Due Date</label>
            <input v-model="findingForm.due_date" type="date" class="qms-input" />
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Corrective Action</label>
          <textarea v-model="findingForm.corrective_action" class="qms-input resize-none" rows="2" placeholder="Describe the corrective action..." />
        </div>
        <!-- Photo evidence upload -->
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Photo Evidence</label>
          <label class="flex items-center gap-2 cursor-pointer border border-dashed border-slate-300 rounded-xl px-4 py-3 hover:border-blue-300 transition-colors">
            <svg class="w-5 h-5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span class="text-[12.5px] text-slate-500">{{ findingPhotoName || 'Click to upload photo evidence' }}</span>
            <input type="file" accept="image/*" class="hidden" @change="onFindingPhoto" />
          </label>
        </div>
        <div v-if="findingError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ findingError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showFindingModal = false">Cancel</button>
        <button class="btn-primary" :disabled="savingFinding" @click="saveFinding">
          {{ savingFinding ? 'Saving...' : editingFinding?.id ? 'Update Finding' : 'Add Finding' }}
        </button>
      </template>
    </QmsModal>

    <!-- MODAL: ADD TEMPLATE ITEM -->
    <QmsModal v-model="showAddTemplate" title="Add Checklist Item" :max-width="480">
      <div class="space-y-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Item Description *</label>
          <input v-model="templateForm.name" class="qms-input" placeholder="What should be checked?" />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Category</label>
            <input v-model="templateForm.category" class="qms-input" placeholder="e.g. Documentation" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Standard</label>
            <select v-model="templateForm.standard" class="qms-input">
              <option value="ISO22000">ISO 22000</option>
              <option value="HACCP">HACCP</option>
              <option value="GMP">GMP</option>
              <option value="FDA">FDA</option>
              <option value="Internal">Internal</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Clause / Reference</label>
          <input v-model="templateForm.clause" class="qms-input" placeholder="e.g. 4.1, 7.2" />
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showAddTemplate = false">Cancel</button>
        <button class="btn-primary" :disabled="savingTemplate" @click="saveTemplate">
          {{ savingTemplate ? 'Saving...' : 'Add Item' }}
        </button>
      </template>
    </QmsModal>

    <!-- MODAL: AUDIT REPORT (printable) -->
    <QmsModal v-if="reportAudit" v-model="showReport" title="Audit Report" :max-width="700">
      <div class="bg-white border border-slate-200 rounded-xl p-6 text-[12.5px]">
        <div class="flex items-start justify-between mb-5 pb-4 border-b border-slate-200">
          <div>
            <div class="text-[20px] font-bold text-[#1e2a4a]">QMS Pro</div>
            <div class="text-[12px] text-slate-400">Quality Management System</div>
          </div>
          <div class="text-right">
            <div class="text-[16px] font-bold text-slate-700">AUDIT REPORT</div>
            <div class="text-[11.5px] text-slate-400">RPT-{{ reportAudit.id }}</div>
            <div class="text-[11.5px] text-slate-400">{{ new Date().toLocaleDateString() }}</div>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4 mb-4">
          <div>
            <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Audit Details</div>
            <div class="space-y-1">
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Audit ID</span><span class="font-mono font-semibold">{{ reportAudit.id }}</span></div>
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Title</span><span class="font-semibold">{{ reportAudit.title }}</span></div>
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Type</span><span class="font-semibold capitalize">{{ reportAudit.type }}</span></div>
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Date</span><span class="font-semibold">{{ reportAudit.date }}</span></div>
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Standard</span><span class="font-semibold">{{ reportAudit.regulatory_std ?? 'N/A' }}</span></div>
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Scope</span><span class="font-semibold">{{ reportAudit.scope ?? 'N/A' }}</span></div>
            </div>
          </div>
          <div>
            <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Summary</div>
            <div class="space-y-1">
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Status</span><span class="font-semibold capitalize">{{ reportAudit.status }}</span></div>
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Lead Auditor</span><span class="font-semibold">{{ reportAudit.lead_auditor ?? 'N/A' }}</span></div>
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Signed By</span><span class="font-semibold italic">{{ reportAudit.signature_name ?? 'Pending' }}</span></div>
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Findings</span><span class="font-semibold">{{ reportFindings.length }}</span></div>
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Critical</span><span class="font-semibold text-red-600">{{ reportFindings.filter((f) => f.severity === 'critical').length }}</span></div>
              <div class="flex gap-2 text-[12px]"><span class="text-slate-500 w-24 shrink-0">Major</span><span class="font-semibold text-amber-600">{{ reportFindings.filter((f) => f.severity === 'major').length }}</span></div>
            </div>
          </div>
        </div>
        <div v-if="reportChecklist.length" class="mb-4">
          <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Checklist Results</div>
          <table class="w-full text-[12px] border border-slate-200 rounded-lg overflow-hidden">
            <thead><tr class="bg-slate-50">
              <th class="text-left px-3 py-2 font-semibold text-slate-600">Item</th>
              <th class="text-left px-3 py-2 font-semibold text-slate-600 w-20">Standard</th>
              <th class="text-center px-3 py-2 font-semibold text-slate-600 w-28">Result</th>
              <th class="text-left px-3 py-2 font-semibold text-slate-600">Notes</th>
            </tr></thead>
            <tbody>
              <tr v-for="item in reportChecklist" :key="item.id" class="border-t border-slate-100">
                <td class="px-3 py-1.5">{{ item.name }}</td>
                <td class="px-3 py-1.5 text-[11px] text-slate-500">{{ item.standard }}</td>
                <td class="px-3 py-1.5 text-center">
                  <span :class="{ 'text-emerald-600 font-bold': item.result === 'compliant', 'text-red-600 font-bold': item.result === 'non_compliant', 'text-amber-600 font-bold': item.result === 'observation', 'text-slate-400': item.result === 'na' || !item.result }">
                    {{ item.result ? item.result.replace('_', ' ').toUpperCase() : 'NOT ASSESSED' }}
                  </span>
                </td>
                <td class="px-3 py-1.5 text-slate-500 text-[11.5px]">{{ item.notes ?? '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="reportFindings.length" class="mb-4">
          <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Findings</div>
          <div v-for="f in reportFindings" :key="f.id" class="mb-2 border border-slate-200 rounded-lg p-3">
            <div class="flex items-center gap-2 mb-1">
              <span :class="severityColor(f.severity)" class="text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase">{{ f.severity }}</span>
              <span class="font-semibold text-[12.5px]">{{ f.title }}</span>
              <span v-if="f.capa_id" class="text-[10px] bg-purple-100 text-purple-700 font-bold px-1.5 py-0.5 rounded-full">CAPA linked</span>
            </div>
            <div class="text-[12px] text-slate-500 mb-1">{{ f.description }}</div>
            <div v-if="f.corrective_action" class="text-[11.5px] text-blue-700 bg-blue-50 px-2 py-1 rounded">CA: {{ f.corrective_action }}</div>
          </div>
        </div>
        <div class="border-t border-slate-200 pt-4 grid grid-cols-2 gap-8 mt-4">
          <div>
            <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-3">Lead Auditor / E-Signature</div>
            <div class="border-b border-slate-300 pb-1 mb-1 min-h-[28px] italic text-slate-700 font-semibold">{{ reportAudit.signature_name ?? reportAudit.lead_auditor ?? '' }}</div>
            <div class="text-[10.5px] text-slate-400">Name / Date: {{ reportAudit.signature_date ?? reportAudit.date }}</div>
          </div>
          <div>
            <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-3">QA Manager Approval</div>
            <div class="border-b border-slate-300 pb-1 mb-1 min-h-[28px]"></div>
            <div class="text-[10.5px] text-slate-400">Name / Date</div>
          </div>
        </div>
        <div class="mt-4 text-[10px] text-slate-300 text-center">Generated by QMS Pro - Confidential - For Internal Use Only</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showReport = false">Close</button>
        <button class="btn-primary" @click="printReport">
          <svg class="w-4 h-4 mr-1.5 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
          Print / Save PDF
        </button>
      </template>
    </QmsModal>

    <!-- MODAL: ADD CALENDAR EVENT -->
    <QmsModal v-model="showAddCalendar" title="Add Regulatory Event" :max-width="480">
      <div class="space-y-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Event Title *</label>
          <input v-model="calendarForm.title" class="qms-input" placeholder="e.g. HACCP Annual Review" />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Standard</label>
            <select v-model="calendarForm.standard" class="qms-input">
              <option value="ISO22000">ISO 22000</option><option value="HACCP">HACCP</option>
              <option value="GMP">GMP</option><option value="FDA">FDA</option><option value="Internal">Internal</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Due Date *</label>
            <input v-model="calendarForm.due_date" type="date" class="qms-input" />
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Frequency</label>
          <select v-model="calendarForm.frequency" class="qms-input">
            <option value="Annual">Annual</option><option value="Semi-annual">Semi-annual</option>
            <option value="Quarterly">Quarterly</option><option value="Monthly">Monthly</option><option value="One-off">One-off</option>
          </select>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Description</label>
          <textarea v-model="calendarForm.description" class="qms-input resize-none" rows="2" />
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showAddCalendar = false">Cancel</button>
        <button class="btn-primary" :disabled="savingCalendar" @click="saveCalendarEvent">
          {{ savingCalendar ? 'Saving...' : 'Add Event' }}
        </button>
      </template>
    </QmsModal>
  </div>
</template>

<script setup lang="ts">
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)

useHead({ title: 'Audits - QMS Pro' })
const supabase = useSupabaseClient() as any
const { currentUser } = useAuth()

const loading         = ref(false)
const loadingFindings = ref(false)
const loadingCalendar = ref(false)
const activeTab       = ref('schedule')
const audits          = ref<any[]>([])
const findings        = ref<any[]>([])
const templates       = ref<any[]>([])
const calendarEvents  = ref<any[]>([])
const allChecklistItems = ref<any[]>([])
const checklistCompact  = ref(false)

const findingFilter       = ref('')
const findingStatusFilter = ref('')
const checklistFilter     = ref('')

const showCreate  = ref(false)
const creating    = ref(false)
const createError = ref('')
const form = reactive({ title: '', type: 'internal', date: '', duration_days: 1, scope: '', areasText: '', regulatory_std: '', lead_auditor: '' })

const showAuditDetail     = ref(false)
const selectedAudit       = ref<any>(null)
const auditChecklistItems = ref<any[]>([])
const savingAudit         = ref(false)
const auditSaveError      = ref('')
const auditEditForm       = reactive({ status: '', lead_auditor: '', signature: '' })

const showFindingModal  = ref(false)
const editingFinding    = ref<any>(null)
const savingFinding     = ref(false)
const findingError      = ref('')
const findingPhotoFile  = ref<File | null>(null)
const findingPhotoName  = ref('')
const findingForm = reactive({ audit_id: '', title: '', description: '', category: 'Documentation', severity: 'major', assigned_name: '', due_date: '', corrective_action: '' })

const showAddTemplate = ref(false)
const savingTemplate  = ref(false)
const templateForm    = reactive({ name: '', category: '', standard: 'ISO22000', clause: '' })

const showReport      = ref(false)
const reportAudit     = ref<any>(null)
const reportFindings  = ref<any[]>([])
const reportChecklist = ref<any[]>([])

const showAddCalendar = ref(false)
const savingCalendar  = ref(false)
const calendarForm    = reactive({ title: '', standard: 'ISO22000', due_date: '', frequency: 'Annual', description: '' })

const complianceCanvas = ref<HTMLCanvasElement | null>(null)
let complianceChart: Chart | null = null

// ── Computed ──────────────────────────────────────────────────
const tabs = computed(() => [
  { label: 'Schedule',            value: 'schedule',   badge: overdueAudits.value.length || null },
  { label: 'Findings',            value: 'findings',   badge: stats.value.openFindings || null },
  { label: 'Checklist Builder',   value: 'checklist',  badge: null },
  { label: 'Regulatory Calendar', value: 'calendar',   badge: stats.value.dueSoon || null },
  { label: 'Compliance',          value: 'compliance', badge: null },
  { label: 'History',             value: 'history',    badge: null },
])

const overdueAudits = computed(() =>
  audits.value.filter((a: any) =>
    a.date && new Date(a.date) < new Date() && !['completed','cancelled'].includes(a.status)
  )
)

const allAuditsHistory = computed(() =>
  [...audits.value].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
)

const complianceByStandard = computed(() => {
  const standards = ['ISO22000', 'HACCP', 'GMP', 'FDA', 'Internal']
  return standards.map(std => {
    const items = allChecklistItems.value.filter((i: any) => i.standard === std && i.result)
    const compliant = items.filter((i: any) => i.result === 'compliant').length
    const total = items.length
    return { name: std, compliant, total, rate: total ? Math.round((compliant / total) * 100) : 0 }
  }).filter(s => s.total > 0)
})

const stats = computed(() => {
  const now   = new Date()
  const in90  = new Date(now); in90.setDate(now.getDate() + 90)
  const open  = findings.value.filter((f: any) => f.status === 'open' || f.status === 'in_progress')
  const assessed = allChecklistItems.value.filter((i: any) => i.result && i.result !== 'na')
  const compliant = assessed.filter((i: any) => i.result === 'compliant').length
  const nonCompliant = assessed.filter((i: any) => i.result === 'non_compliant').length
  const rate = assessed.length ? Math.round((compliant / assessed.length) * 100) : 0
  const thisYear = new Date().getFullYear().toString()
  return {
    upcoming:        audits.value.filter((a: any) => { const d = new Date(a.date); return d >= now && d <= in90 }).length,
    openFindings:    open.length,
    critical:        open.filter((f: any) => f.severity === 'critical').length,
    complianceRate:  assessed.length ? `${rate}%` : '-',
    complianceNum:   rate,
    compliantCount:  compliant,
    nonCompliantCount: nonCompliant,
    assessed:        assessed.length,
    thisYear:        audits.value.filter((a: any) => a.date?.startsWith(thisYear)).length,
    completed:       audits.value.filter((a: any) => a.status === 'completed').length,
    dueSoon:         calendarEvents.value.filter((e: any) => isDueSoon(e.due_date)).length,
  }
})

const filteredFindings = computed(() => {
  let f = findings.value
  if (findingFilter.value) f = f.filter((x: any) => x.severity === findingFilter.value)
  if (findingStatusFilter.value) f = f.filter((x: any) => x.status === findingStatusFilter.value)
  return f
})

const filteredTemplates = computed(() =>
  checklistFilter.value ? templates.value.filter((t: any) => t.standard === checklistFilter.value) : templates.value
)

// ── Helpers ───────────────────────────────────────────────────
function statusLabel(s: string) {
  const m: Record<string,string> = { scheduled:'Scheduled', in_progress:'In Progress', completed:'Completed', cancelled:'Cancelled', open:'Open', closed:'Closed', verified:'Verified', preparing:'Preparing' }
  return m[s] ?? s
}
function statusColor(s: string) {
  const m: Record<string,string> = { scheduled:'bg-blue-100 text-blue-700', in_progress:'bg-amber-100 text-amber-700', completed:'bg-emerald-100 text-emerald-700', cancelled:'bg-slate-100 text-slate-500', open:'bg-red-100 text-red-700', closed:'bg-emerald-100 text-emerald-700', preparing:'bg-purple-100 text-purple-700' }
  return m[s] ?? 'bg-slate-100 text-slate-500'
}
function typeColor(t: string) { return t === 'internal' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700' }
function severityColor(s: string) {
  const m: Record<string,string> = { critical:'bg-red-100 text-red-700', major:'bg-amber-100 text-amber-700', minor:'bg-blue-100 text-blue-700', observation:'bg-slate-100 text-slate-600' }
  return m[s] ?? 'bg-slate-100 text-slate-500'
}
function standardColor(s: string) {
  const m: Record<string,string> = { ISO22000:'bg-blue-100 text-blue-700', HACCP:'bg-emerald-100 text-emerald-700', GMP:'bg-purple-100 text-purple-700', FDA:'bg-red-100 text-red-700', Internal:'bg-slate-100 text-slate-600' }
  return m[s] ?? 'bg-slate-100 text-slate-500'
}
function isPastDue(d: string) { return !!d && new Date(d) < new Date() }
function isDueSoon(d: string) {
  if (!d) return false
  const diff = new Date(d).getTime() - Date.now()
  return diff > 0 && diff < 30 * 86400000
}
function isOverdue(a: any) {
  return a.date && new Date(a.date) < new Date() && !['completed','cancelled'].includes(a.status)
}
function daysUntil(d: string) {
  const diff = new Date(d).getTime() - Date.now()
  if (diff < 0) return 'Overdue'
  const days = Math.ceil(diff / 86400000)
  return `${days} day${days !== 1 ? 's' : ''} away`
}

// ── Data ──────────────────────────────────────────────────────
async function fetchAudits() {
  loading.value = true
  const { data } = await supabase
    .from('audits')
    .select('id, title, type, status, date, duration_days, lead_auditor, regulatory_std, scope, areas, notes, signature_name, signature_date')
    .order('date', { ascending: false })
  const rows = (data ?? []) as any[]
  for (const a of rows) {
    const { count } = await supabase.from('audit_findings').select('*', { count: 'exact', head: true }).eq('audit_id', a.id)
    a.finding_count = count ?? 0
  }
  audits.value = rows
  loading.value = false
}

async function fetchFindings() {
  loadingFindings.value = true
  const { data } = await supabase.from('audit_findings').select('*').order('created_at', { ascending: false })
  findings.value = (data ?? []) as any[]
  loadingFindings.value = false
}

async function fetchTemplates() {
  const { data } = await supabase.from('audit_checklist_templates').select('*').order('sort_order')
  templates.value = (data ?? []) as any[]
}

async function fetchCalendar() {
  loadingCalendar.value = true
  const { data } = await supabase.from('regulatory_calendar').select('*').order('due_date', { ascending: true })
  calendarEvents.value = (data ?? []) as any[]
  loadingCalendar.value = false
}

async function fetchAllChecklistItems() {
  const { data } = await supabase.from('audit_checklist_items').select('*')
  allChecklistItems.value = (data ?? []) as any[]
}

// ── Actions ───────────────────────────────────────────────────
function openCreate() {
  Object.assign(form, { title: '', type: 'internal', date: '', duration_days: 1, scope: '', areasText: '', regulatory_std: '', lead_auditor: '' })
  createError.value = ''
  showCreate.value = true
}

async function handleCreate() {
  if (!form.title || !form.date) { createError.value = 'Title and date are required'; return }
  creating.value = true; createError.value = ''
  try {
    const id    = `AUD-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`
    const areas = form.areasText ? form.areasText.split(',').map((s: string) => s.trim()).filter(Boolean) : []
    const { error } = await supabase.from('audits').insert({
      id, title: form.title, type: form.type, date: form.date,
      duration_days: Number(form.duration_days) || 1,
      scope: form.scope || null,
      lead_auditor: form.lead_auditor || null,
      areas: areas.length ? areas : null,
      regulatory_std: form.regulatory_std || null,
      status: 'scheduled',
    })
    if (error) throw error
    showCreate.value = false
    await fetchAudits()
  } catch (e: any) { createError.value = e.message }
  finally { creating.value = false }
}

async function openAuditDetail(audit: any) {
  selectedAudit.value = audit
  auditEditForm.status = audit.status
  auditEditForm.lead_auditor = audit.lead_auditor ?? ''
  auditEditForm.signature = ''
  auditSaveError.value = ''
  const { data } = await supabase.from('audit_checklist_items').select('*').eq('audit_id', audit.id).order('sort_order')
  auditChecklistItems.value = (data ?? []) as any[]
  showAuditDetail.value = true
}

async function loadAuditChecklist() {
  if (!selectedAudit.value) return
  const { data: tmpl } = await supabase.from('audit_checklist_templates').select('*').order('sort_order')
  const rows = (tmpl ?? []).map((t: any) => ({
    audit_id: selectedAudit.value.id, template_id: t.id, name: t.name,
    category: t.category, standard: t.standard, clause: t.clause, sort_order: t.sort_order
  }))
  await supabase.from('audit_checklist_items').insert(rows)
  const { data } = await supabase.from('audit_checklist_items').select('*').eq('audit_id', selectedAudit.value.id).order('sort_order')
  auditChecklistItems.value = (data ?? []) as any[]
}

async function setItemResult(item: any, result: string) {
  item.result = result
  await supabase.from('audit_checklist_items').update({ result }).eq('id', item.id)
  await fetchAllChecklistItems()
  if (result === 'non_compliant') openAddFindingFromItem(item)
}

async function saveChecklistItem(item: any) {
  await supabase.from('audit_checklist_items').update({ notes: item.notes }).eq('id', item.id)
}

async function uploadChecklistPhoto(event: Event, item: any) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const path = `audit-evidence/${item.id}/${Date.now()}_${file.name}`
  const { error } = await supabase.storage.from('qc-evidence').upload(path, file, { upsert: true })
  if (!error) {
    item.evidence_path = path
    await supabase.from('audit_checklist_items').update({ evidence_path: path }).eq('id', item.id)
  }
}

async function saveAudit() {
  savingAudit.value = true; auditSaveError.value = ''
  try {
    const updates: Record<string,any> = {
      status: auditEditForm.status,
      lead_auditor: auditEditForm.lead_auditor || null,
    }
    // E-signature on completion
    if (auditEditForm.status === 'completed') {
      if (!auditEditForm.signature.trim()) {
        auditSaveError.value = 'Electronic signature required to complete audit'
        savingAudit.value = false
        return
      }
      updates.signature_name = auditEditForm.signature.trim()
      updates.signature_date = new Date().toISOString().split('T')[0]
    }
    const { error } = await supabase.from('audits').update(updates).eq('id', selectedAudit.value.id)
    if (error) throw error
    await fetchAudits()
    showAuditDetail.value = false
  } catch (e: any) { auditSaveError.value = e.message }
  finally { savingAudit.value = false }
}

function openAddFinding(f: any) {
  editingFinding.value = f
  findingPhotoFile.value = null; findingPhotoName.value = ''
  Object.assign(findingForm, {
    audit_id: f?.audit_id ?? (audits.value[0]?.id ?? ''), title: f?.title ?? '',
    description: f?.description ?? '', category: f?.category ?? 'Documentation',
    severity: f?.severity ?? 'major', assigned_name: f?.assigned_name ?? '',
    due_date: f?.due_date ?? '', corrective_action: f?.corrective_action ?? ''
  })
  findingError.value = ''
  showFindingModal.value = true
}

function openAddFindingFromItem(item: any) {
  editingFinding.value = null
  findingPhotoFile.value = null; findingPhotoName.value = ''
  Object.assign(findingForm, {
    audit_id: selectedAudit.value?.id ?? '', title: `Non-compliance: ${item.name}`,
    description: item.notes ?? '', category: item.category ?? 'Documentation',
    severity: 'major', assigned_name: '', due_date: '', corrective_action: ''
  })
  findingError.value = ''
  showFindingModal.value = true
}

function onFindingPhoto(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) { findingPhotoFile.value = file; findingPhotoName.value = file.name }
}

async function saveFinding() {
  if (!findingForm.audit_id || !findingForm.title) { findingError.value = 'Audit and title are required'; return }
  savingFinding.value = true; findingError.value = ''
  try {
    let evidence_path = null
    if (findingPhotoFile.value) {
      const path = `findings/${Date.now()}_${findingPhotoFile.value.name}`
      const { error: upErr } = await supabase.storage.from('qc-evidence').upload(path, findingPhotoFile.value, { upsert: true })
      if (!upErr) evidence_path = path
    }
    if (editingFinding.value?.id) {
      const { error } = await supabase.from('audit_findings').update({ ...findingForm, ...(evidence_path ? { evidence_path } : {}) }).eq('id', editingFinding.value.id)
      if (error) throw error
    } else {
      const { error } = await supabase.from('audit_findings').insert({ ...findingForm, status: 'open', ...(evidence_path ? { evidence_path } : {}) })
      if (error) throw error
    }
    showFindingModal.value = false
    await fetchFindings(); await fetchAudits()
  } catch (e: any) { findingError.value = e.message }
  finally { savingFinding.value = false }
}

async function closeFinding(f: any) {
  await supabase.from('audit_findings').update({ status: 'closed', closed_at: new Date().toISOString() }).eq('id', f.id)
  f.status = 'closed'
}

async function createCAPAFromFinding(f: any) {
  const capaId = `CAPA-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`
  try {
    const { error } = await supabase.from('capa_issues').insert({
      id: capaId,
      title: `Audit Finding: ${f.title}`,
      description: f.description ?? f.title,
      root_cause: f.category ?? 'Audit Finding',
      severity: f.severity === 'critical' ? 'high' : f.severity === 'major' ? 'medium' : 'low',
      status: 'open',
      source: 'audit',
      date_opened: new Date().toISOString().split('T')[0],
      action_taken: f.corrective_action ?? '',
    })
    if (error) throw error
    // Link back to finding
    await supabase.from('audit_findings').update({ capa_id: capaId }).eq('id', f.id)
    f.capa_id = capaId
    alert(`CAPA created: ${capaId} — View in CAPA Management`)
  } catch (e: any) {
    alert('Could not create CAPA: ' + e.message)
  }
}

async function saveTemplate() {
  if (!templateForm.name) return
  savingTemplate.value = true
  try {
    await supabase.from('audit_checklist_templates').insert({ ...templateForm })
    await fetchTemplates()
    showAddTemplate.value = false
    Object.assign(templateForm, { name: '', category: '', standard: 'ISO22000', clause: '' })
  } finally { savingTemplate.value = false }
}

async function deleteTemplate(t: any) {
  await supabase.from('audit_checklist_templates').delete().eq('id', t.id)
  templates.value = templates.value.filter((x: any) => x.id !== t.id)
}

async function openReport(audit: any) {
  reportAudit.value = audit
  const { data: f } = await supabase.from('audit_findings').select('*').eq('audit_id', audit.id)
  reportFindings.value = (f ?? []) as any[]
  const { data: c } = await supabase.from('audit_checklist_items').select('*').eq('audit_id', audit.id).order('sort_order')
  reportChecklist.value = (c ?? []) as any[]
  showReport.value = true
}

function printReport() { window.print() }

async function saveCalendarEvent() {
  if (!calendarForm.title || !calendarForm.due_date) return
  savingCalendar.value = true
  try {
    await supabase.from('regulatory_calendar').insert({ ...calendarForm })
    await fetchCalendar()
    showAddCalendar.value = false
    Object.assign(calendarForm, { title: '', standard: 'ISO22000', due_date: '', frequency: 'Annual', description: '' })
  } finally { savingCalendar.value = false }
}

// ── Compliance Chart ──────────────────────────────────────────
function renderComplianceChart() {
  if (!complianceCanvas.value || !complianceByStandard.value.length) return
  if (complianceChart) { complianceChart.destroy(); complianceChart = null }
  const labels = complianceByStandard.value.map((s: any) => s.name)
  const data   = complianceByStandard.value.map((s: any) => s.rate)
  const colors = data.map((r: number) => r >= 80 ? '#10b981' : r >= 60 ? '#f59e0b' : '#ef4444')
  complianceChart = new Chart(complianceCanvas.value, {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Compliance %', data, backgroundColor: colors, borderRadius: 6 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { min: 0, max: 100, ticks: { callback: (v: any) => v + '%' } } }
    }
  })
}

// ── Add capa_id and evidence columns if missing ───────────────
async function ensureColumns() {
  // These will fail silently if columns already exist
  await supabase.rpc('exec_sql', { sql: 'ALTER TABLE audit_findings ADD COLUMN IF NOT EXISTS capa_id TEXT' }).catch(() => {})
  await supabase.rpc('exec_sql', { sql: 'ALTER TABLE audit_findings ADD COLUMN IF NOT EXISTS evidence_path TEXT' }).catch(() => {})
  await supabase.rpc('exec_sql', { sql: 'ALTER TABLE audit_checklist_items ADD COLUMN IF NOT EXISTS evidence_path TEXT' }).catch(() => {})
  await supabase.rpc('exec_sql', { sql: 'ALTER TABLE audits ADD COLUMN IF NOT EXISTS signature_name TEXT' }).catch(() => {})
  await supabase.rpc('exec_sql', { sql: 'ALTER TABLE audits ADD COLUMN IF NOT EXISTS signature_date TEXT' }).catch(() => {})
}

onMounted(async () => {
  await fetchAudits()
  await fetchFindings()
  await fetchTemplates()
  await fetchCalendar()
  await fetchAllChecklistItems()
})

watch(activeTab, async (val) => {
  if (val === 'findings') await fetchFindings()
  if (val === 'checklist') await fetchTemplates()
  if (val === 'calendar') await fetchCalendar()
  if (val === 'compliance') { await fetchAllChecklistItems(); await nextTick(); renderComplianceChart() }
  if (val === 'history') await fetchAudits()
})
</script>