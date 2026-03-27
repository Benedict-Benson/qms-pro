<template>
  <div>
    <!-- ── HEADER ──────────────────────────────────────────────── -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Training Management</h1>
        <p class="page-subtitle">Programs · Compliance · AI Risk · Matrix · Analytics</p>
      </div>
      <div class="flex gap-2 items-center">
        <!-- Notifications bell -->
        <button class="relative btn-outline p-2" @click="showNotifDrawer = !showNotifDrawer">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span v-if="unreadNotifs > 0" class="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">{{ unreadNotifs }}</span>
        </button>
        <!-- Run automation -->
        <button v-if="can('runAutomation')" class="btn-outline text-[12.5px] flex items-center gap-1.5" :disabled="automating" @click="runAutomation">
          <span v-if="automating" class="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></span>
          ⚡ Run Automation
        </button>
        <button v-if="can('createProgram')" class="btn-outline text-[13px]" @click="openCreateProgram">+ Add Program</button>
        <button v-if="can('assignTraining')" class="btn-primary" @click="showAddRecord = true; loadProfiles()">+ Assign Training</button>
      </div>
    </div>

    <!-- ── NOTIFICATION DRAWER ────────────────────────────────── -->
    <div v-if="showNotifDrawer" class="mb-5 card border-amber-200 bg-amber-50/30">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-[13px] font-bold text-slate-700">Training Notifications <span class="text-amber-600">({{ unreadNotifs }} unread)</span></h3>
        <button class="text-[12px] text-slate-400 hover:text-slate-600" @click="showNotifDrawer = false">✕</button>
      </div>
      <div v-if="!notifications.length" class="text-[12.5px] text-slate-400 text-center py-4">No notifications</div>
      <div v-for="n in notifications.slice(0, 8)" :key="n.id"
        class="flex items-start gap-3 p-2.5 rounded-xl border mb-2 last:mb-0 cursor-pointer transition-colors"
        :class="n.is_read ? 'bg-white border-slate-100 opacity-60' : notifBg(n.type)"
        @click="markNotificationRead(n.id); n.link && $router.push(n.link)">
        <span class="text-[16px] shrink-0 mt-0.5">{{ notifIcon(n.type) }}</span>
        <div class="flex-1 min-w-0">
          <div class="text-[12.5px] font-semibold truncate" :class="n.is_read ? 'text-slate-500' : 'text-slate-800'">{{ n.title }}</div>
          <div class="text-[11.5px] text-slate-500 leading-snug mt-0.5">{{ n.message }}</div>
          <div class="text-[10.5px] text-slate-400 mt-1">{{ new Date(n.created_at).toLocaleString() }}</div>
        </div>
      </div>
    </div>

    <!-- ── KPI CARDS ──────────────────────────────────────────── -->
    <div class="grid grid-cols-6 gap-4 mb-6">
      <div class="card text-center py-4 cursor-pointer hover:border-blue-200" @click="activeTab = 'employees'">
        <div class="text-[26px] font-bold text-blue-600">{{ stats.total }}</div>
        <div class="text-[11.5px] text-slate-500 mt-0.5">Total Employees</div>
      </div>
      <div class="card text-center py-4 cursor-pointer hover:border-emerald-200" @click="filterCompliance = 'compliant'">
        <div class="text-[26px] font-bold text-emerald-600">{{ stats.compliant }}</div>
        <div class="text-[11.5px] text-slate-500 mt-0.5">Fully Compliant</div>
      </div>
      <div class="card text-center py-4 cursor-pointer hover:border-amber-200" @click="activeTab = 'employees'">
        <div class="text-[26px] font-bold text-amber-500">{{ stats.inProgress }}</div>
        <div class="text-[11.5px] text-slate-500 mt-0.5">In Progress</div>
      </div>
      <div class="card text-center py-4 cursor-pointer hover:border-red-200" @click="activeTab = 'expiring'">
        <div class="text-[26px] font-bold text-red-500">{{ stats.expiringSoon }}</div>
        <div class="text-[11.5px] text-slate-500 mt-0.5">Expiring Soon</div>
      </div>
      <div class="card text-center py-4 bg-orange-50 border-orange-200 cursor-pointer hover:border-orange-400" @click="activeTab = 'atrisk'">
        <div class="text-[26px] font-bold text-orange-600">{{ stats.atRisk }}</div>
        <div class="text-[11.5px] text-orange-500 mt-0.5">AI At-Risk</div>
      </div>
      <div class="card text-center py-4" :class="stats.blocked > 0 ? 'bg-red-50 border-red-200' : ''">
        <div class="text-[26px] font-bold" :class="stats.blocked > 0 ? 'text-red-600' : 'text-slate-400'">{{ stats.blocked }}</div>
        <div class="text-[11.5px] mt-0.5" :class="stats.blocked > 0 ? 'text-red-500' : 'text-slate-400'">🔒 Blocked</div>
      </div>
    </div>

    <!-- ── TABS ───────────────────────────────────────────────── -->
    <div class="flex gap-0 mb-5 border-b border-slate-200 overflow-x-auto no-scrollbar">
      <button v-for="t in tabs" :key="t.value"
        class="px-4 py-2.5 text-[12.5px] font-medium border-b-2 -mb-px whitespace-nowrap transition-colors"
        :class="activeTab === t.value ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'"
        @click="activeTab = t.value">
        {{ t.label }}
        <span v-if="t.badge" class="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full font-bold" :class="t.badgeClass">{{ t.badge }}</span>
      </button>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         TAB: EMPLOYEE TRAINING
    ══════════════════════════════════════════════════════════ -->
    <div v-if="activeTab === 'employees'">
      <!-- Filter bar -->
      <div class="flex gap-2 mb-4 flex-wrap items-center">
        <input v-model="empSearch" class="qms-input w-52 text-[13px]" placeholder="Search employee..." />
        <select v-model="filterCompliance" class="qms-select text-[13px]">
          <option value="">All employees</option>
          <option value="compliant">Compliant only</option>
          <option value="non-compliant">Non-compliant</option>
          <option value="expiring">Expiring soon</option>
          <option value="blocked">Blocked</option>
        </select>
        <select v-model="filterDept" class="qms-select text-[13px]">
          <option value="">All departments</option>
          <option v-for="d in departments" :key="d" :value="d">{{ d }}</option>
        </select>
        <span class="ml-auto text-[12px] text-slate-400">{{ filteredEmployees.length }} employees</span>
      </div>

      <div v-if="loading" class="card py-10 text-center text-slate-400">Loading...</div>
      <div v-else-if="filteredEmployees.length === 0" class="card py-14 text-center text-slate-400">No employees found.</div>

      <div v-else class="space-y-4">
        <div v-for="emp in filteredEmployees" :key="emp.id" class="card"
          :class="emp.isBlocked ? 'border-red-300 bg-red-50/20' : emp.hasExpired ? 'border-orange-300' : ''">
          <!-- Employee header -->
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center text-white text-[15px] font-bold shrink-0"
                :class="emp.isCompliant ? 'bg-emerald-500' : emp.hasExpired ? 'bg-red-500' : 'bg-blue-600'">
                {{ emp.full_name?.charAt(0) ?? '?' }}
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-[15px] font-semibold text-slate-800">{{ emp.full_name }}</span>
                  <span v-if="emp.isBlocked" class="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold">🔒 BLOCKED</span>
                  <span v-if="emp.riskLevel && emp.riskLevel !== 'low'" class="text-[10px] px-1.5 py-0.5 rounded-full font-bold" :class="riskColor(emp.riskLevel)">
                    {{ emp.riskLevel.toUpperCase() }} RISK
                  </span>
                </div>
                <div class="text-[12px] text-slate-400">{{ emp.role }}{{ emp.department ? ' · ' + emp.department : '' }}</div>
              </div>
            </div>
            <div class="flex items-center gap-4">
              <!-- Missing training warning -->
              <div v-if="missingTrainingForEmployee(emp).length" class="text-[11.5px] text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                ⚠ {{ missingTrainingForEmployee(emp).length }} required training(s) missing
              </div>
              <!-- Progress -->
              <div class="flex items-center gap-2">
                <span class="text-[12px] text-slate-500">{{ emp.courses.filter((c) => c.status === 'completed').length }}/{{ emp.courses.length }}</span>
                <div class="w-[80px] h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div class="h-full rounded-full" :class="complianceBarColor(emp)" :style="{ width: emp.compliancePct + '%' }"/>
                </div>
                <span class="text-[12px] font-bold" :class="emp.isCompliant ? 'text-emerald-600' : 'text-slate-500'">{{ emp.compliancePct }}%</span>
              </div>
            </div>
          </div>

          <!-- Courses table -->
          <table class="qms-table">
            <thead><tr><th>Program</th><th>Category</th><th>Status</th><th>Score</th><th>Completed</th><th>Expires</th><th>Materials</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="course in emp.courses" :key="course.id"
                :class="course.blocked ? 'bg-red-50' : course.expiry_date && course.expiry_date < today ? 'bg-orange-50' : 'hover:bg-slate-50/60'">
                <td class="font-medium text-[13px]">
                  {{ course.program?.name ?? '—' }}
                  <span v-if="course.program?.is_mandatory" class="ml-1 text-[9px] bg-amber-100 text-amber-700 px-1 rounded font-bold">MANDATORY</span>
                  <span v-if="course.auto_assigned" class="ml-1 text-[9px] bg-blue-100 text-blue-600 px-1 rounded">auto</span>
                </td>
                <td class="text-[12px] text-slate-500">{{ course.program?.category ?? '—' }}</td>
                <td>
                  <QmsBadge :status="course.blocked ? 'high' : course.status" :label="course.blocked ? '🔒 BLOCKED' : fmt.statusLabel(course.status)" />
                </td>
                <td class="text-[13px]">
                  <span v-if="course.score != null"
                    :class="course.score >= (course.program?.passing_score ?? 80) ? 'text-emerald-600 font-semibold' : 'text-red-500 font-semibold'">
                    {{ course.score }}%
                  </span>
                  <span v-else class="text-slate-300">—</span>
                </td>
                <td class="text-[12.5px] text-slate-500">{{ course.completed_date ?? '—' }}</td>
                <td class="text-[12.5px]"
                  :class="course.expiry_date && daysUntil(course.expiry_date) <= 7 ? 'text-red-600 font-bold' : course.expiry_date && daysUntil(course.expiry_date) <= 30 ? 'text-amber-600 font-semibold' : 'text-slate-500'">
                  {{ course.expiry_date ?? '—' }}
                  <span v-if="course.expiry_date && daysUntil(course.expiry_date) >= 0" class="text-[11px] ml-0.5 opacity-70">({{ daysUntil(course.expiry_date) }}d)</span>
                  <span v-if="course.expiry_date && course.expiry_date < today" class="text-[10px] bg-red-100 text-red-600 px-1 rounded ml-1">EXPIRED</span>
                </td>
                <td>
                  <button class="text-blue-600 text-[12px] hover:underline" @click="openMaterials(course, emp)">View →</button>
                </td>
                <td>
                  <button v-if="can('editRecord')" class="text-blue-600 text-[12.5px] hover:underline" @click="openRecord(course, emp)">
                    {{ course.status === 'completed' ? 'Edit' : 'Update' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         TAB: AI AT-RISK
    ══════════════════════════════════════════════════════════ -->
    <div v-else-if="activeTab === 'atrisk'">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-[14px] font-bold text-slate-700">AI Risk Assessment</h3>
        <button class="btn-primary text-[12.5px]" :disabled="scoringRisk" @click="runRiskScoring">
          {{ scoringRisk ? '🤖 Analyzing...' : '🤖 Re-score All Employees' }}
        </button>
      </div>

      <div v-if="!atRisk.length" class="card py-12 text-center">
        <div class="text-[32px] mb-2">🎉</div>
        <div class="text-[14px] font-semibold text-slate-700 mb-1">No At-Risk Employees</div>
        <div class="text-[13px] text-slate-400">All employees meet compliance thresholds. Run scoring to refresh.</div>
      </div>

      <div v-else class="space-y-3">
        <div v-for="emp in atRisk" :key="emp.id"
          class="card border-l-4"
          :class="emp.riskLevel === 'critical' ? 'border-l-red-500 bg-red-50/30' : 'border-l-orange-400 bg-orange-50/20'">
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shrink-0"
                :class="emp.riskLevel === 'critical' ? 'bg-red-500' : 'bg-orange-500'">
                {{ emp.full_name?.charAt(0) }}
              </div>
              <div>
                <div class="text-[14px] font-semibold text-slate-800">{{ emp.full_name }}</div>
                <div class="text-[12px] text-slate-400">{{ emp.role }}{{ emp.department ? ' · ' + emp.department : '' }}</div>
              </div>
            </div>
            <div class="flex items-center gap-3 shrink-0">
              <div class="text-right">
                <div class="text-[22px] font-bold" :class="emp.riskLevel === 'critical' ? 'text-red-600' : 'text-orange-600'">
                  {{ emp.compliancePct }}%
                </div>
                <div class="text-[11px] text-slate-400">Compliance</div>
              </div>
              <span class="text-[11px] font-bold px-2.5 py-1 rounded-full" :class="riskColor(emp.riskLevel)">
                {{ emp.riskLevel?.toUpperCase() }} RISK
              </span>
            </div>
          </div>

          <!-- Risk factors -->
          <div class="mt-3 flex flex-wrap gap-2">
            <span v-if="emp.hasExpired" class="text-[11px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full">⛔ Expired certifications</span>
            <span v-if="emp.expiringSoon > 0" class="text-[11px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">⏰ {{ emp.expiringSoon }} expiring soon</span>
            <span v-if="emp.isBlocked" class="text-[11px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full">🔒 Access blocked</span>
            <span v-if="missingTrainingForEmployee(emp).length" class="text-[11px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
              📚 {{ missingTrainingForEmployee(emp).length }} required training(s) not assigned
            </span>
          </div>

          <!-- AI recommendation -->
          <div v-if="empRiskDetails[emp.id]" class="mt-3 bg-white rounded-xl border border-slate-200 px-3 py-2.5 text-[12.5px] text-slate-600">
            <span class="font-semibold text-blue-700">AI Recommendation:</span> {{ empRiskDetails[emp.id].recommendation }}
          </div>

          <!-- Actions -->
          <div class="mt-3 flex gap-2">
            <button v-if="can('assignTraining')" class="btn-primary text-[12px] py-1.5 px-3" @click="openQuickAssign(emp)">
              + Assign Training
            </button>
            <button class="btn-outline text-[12px] py-1.5 px-3" @click="activeTab = 'employees'; empSearch = emp.full_name">
              View Details
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         TAB: PROGRAMS
    ══════════════════════════════════════════════════════════ -->
    <div v-else-if="activeTab === 'programs'" class="card">
      <div class="flex items-center justify-between mb-5">
        <h3 class="card-title mb-0">Training Programs</h3>
        <button v-if="can('createProgram')" class="btn-outline text-[12.5px]" @click="openCreateProgram">+ Add Program</button>
      </div>
      <div v-if="loading" class="py-8 text-center text-slate-400">Loading...</div>
      <div v-else class="space-y-3">
        <div v-for="p in programs" :key="p.id"
          class="border border-slate-200 rounded-xl hover:border-blue-200 transition-colors">
          <div class="flex items-center justify-between px-5 py-4">
            <div class="flex items-center gap-4">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" :class="categoryBg(p.category)">
                <svg class="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/></svg>
              </div>
              <div>
                <div class="text-[14.5px] font-semibold text-slate-800">{{ p.name }}</div>
                <div class="text-[12px] text-slate-400 mt-0.5 flex items-center gap-2">
                  <span>{{ p.category }}</span>
                  <span v-if="p.duration_hours">· {{ p.duration_hours }}h</span>
                  <span v-if="p.is_mandatory" class="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase">Mandatory</span>
                </div>
              </div>
            </div>
            <div class="flex items-center gap-5">
              <!-- Live effectiveness stats -->
              <div class="text-center">
                <div class="text-[18px] font-bold text-slate-800">{{ p.enrolledCount ?? 0 }}</div>
                <div class="text-[10.5px] text-slate-400">Enrolled</div>
              </div>
              <div v-if="p.livePassRate != null" class="text-center">
                <div class="text-[18px] font-bold" :class="p.livePassRate >= 80 ? 'text-emerald-600' : 'text-red-500'">{{ p.livePassRate }}%</div>
                <div class="text-[10.5px] text-slate-400">Pass Rate</div>
              </div>
              <div v-if="p.liveAvgScore != null" class="text-center">
                <div class="text-[18px] font-bold text-blue-600">{{ p.liveAvgScore }}%</div>
                <div class="text-[10.5px] text-slate-400">Avg Score</div>
              </div>
              <div class="text-center">
                <div class="text-[18px] font-bold text-blue-600">{{ p.materialCount ?? 0 }}</div>
                <div class="text-[10.5px] text-slate-400">Materials</div>
              </div>
              <div class="flex items-center gap-2">
                <button v-if="can('editProgram')" class="btn-outline text-[12.5px] py-1.5 px-3" @click="openProgram(p)">Edit</button>
                <button class="btn-outline text-[12.5px] py-1.5 px-3 text-blue-600 border-blue-200" @click="openProgramMaterials(p)">Materials</button>
                <button class="btn-outline text-[12.5px] py-1.5 px-3 text-purple-600 border-purple-200" @click="openQuizManager(p)">Quiz</button>
                <button v-if="can('assignTraining')" class="btn-primary text-[12.5px] py-1.5 px-3" @click="quickEnroll(p)">+ Assign</button>
              </div>
            </div>
          </div>
          <div v-if="p.description" class="px-5 pb-3 text-[12.5px] text-slate-500 border-t border-slate-100 pt-3">{{ p.description }}</div>
        </div>
        <div v-if="!programs.length" class="py-12 text-center text-slate-400 text-[13.5px]">No programs yet.</div>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         TAB: TRAINING MATRIX
    ══════════════════════════════════════════════════════════ -->
    <div v-else-if="activeTab === 'matrix'">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-[14px] font-bold text-slate-700">Training Matrix — Role Requirements</h3>
        <button v-if="can('manageMatrix')" class="btn-primary text-[12.5px]" @click="showAddMatrixRule = true">+ Add Rule</button>
      </div>

      <!-- Matrix table by role -->
      <div class="card overflow-x-auto">
        <table class="qms-table">
          <thead>
            <tr>
              <th>Role</th><th>Department</th><th>Required Training</th><th>Due Within</th><th>Mandatory</th><th v-if="can('manageMatrix')">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="rule in matrix" :key="rule.id">
              <td class="font-semibold text-[13px] text-blue-700">{{ rule.role }}</td>
              <td class="text-[12.5px] text-slate-500">{{ rule.department ?? 'All' }}</td>
              <td>
                <span class="text-[13px] font-medium">{{ rule.program?.name ?? rule.program_id }}</span>
                <span class="ml-2 text-[11px] text-slate-400 capitalize">{{ rule.program?.category }}</span>
              </td>
              <td class="text-[12.5px]">{{ rule.due_within_days ?? 30 }} days</td>
              <td>
                <span class="text-[11px] font-bold px-1.5 py-0.5 rounded" :class="rule.is_mandatory ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'">
                  {{ rule.is_mandatory ? 'Mandatory' : 'Optional' }}
                </span>
              </td>
              <td v-if="can('manageMatrix')">
                <button class="text-red-400 text-[12px] hover:text-red-600" @click="removeMatrixRule(rule.id)">Remove</button>
              </td>
            </tr>
            <tr v-if="!matrix.length">
              <td colspan="6" class="text-center py-8 text-slate-400">No matrix rules yet. Add role-based requirements above.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         TAB: EXPIRING
    ══════════════════════════════════════════════════════════ -->
    <div v-else-if="activeTab === 'expiring'" class="card">
      <h3 class="card-title">Expiring Certifications — Next 90 Days</h3>
      <div v-if="loading" class="py-8 text-center text-slate-400">Loading...</div>
      <table v-else class="qms-table">
        <thead><tr><th>Employee</th><th>Role</th><th>Program</th><th>Mandatory</th><th>Expiry</th><th>Days Left</th><th>Action</th></tr></thead>
        <tbody>
          <tr v-for="e in expiring" :key="e.id" :class="daysUntil(e.expiry_date) <= 7 ? 'bg-red-50' : daysUntil(e.expiry_date) <= 30 ? 'bg-amber-50/50' : ''">
            <td class="font-medium text-[13px]">{{ e.employee?.full_name ?? '—' }}</td>
            <td class="text-[12px] text-slate-500">{{ e.employee?.role ?? '—' }}</td>
            <td class="text-[13px]">{{ e.program?.name ?? '—' }}</td>
            <td>
              <span v-if="e.program?.is_mandatory" class="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">MANDATORY</span>
              <span v-else class="text-slate-400 text-[12px]">—</span>
            </td>
            <td class="text-[13px]">{{ e.expiry_date }}</td>
            <td>
              <span class="font-bold text-[13px]" :class="daysUntil(e.expiry_date) <= 7 ? 'text-red-600' : daysUntil(e.expiry_date) <= 30 ? 'text-amber-600' : 'text-slate-600'">
                {{ daysUntil(e.expiry_date) }} days
              </span>
            </td>
            <td>
              <button :class="daysUntil(e.expiry_date) <= 7 ? 'btn-primary' : 'btn-outline'" class="text-[12px] py-1 px-3" @click="openRecord(e, null)">
                {{ daysUntil(e.expiry_date) <= 7 ? '⚠ Urgent Renew' : 'Renew' }}
              </button>
            </td>
          </tr>
          <tr v-if="!expiring.length">
            <td colspan="7" class="text-center py-10 text-slate-400">No certifications expiring soon.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         TAB: EFFECTIVENESS ANALYTICS
    ══════════════════════════════════════════════════════════ -->
    <div v-else-if="activeTab === 'analytics'">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-[14px] font-bold text-slate-700">Training Effectiveness Analytics</h3>
        <button class="btn-outline text-[12.5px]" :disabled="computingEffectiveness" @click="computeAllEffectiveness">
          {{ computingEffectiveness ? 'Computing...' : '↻ Refresh Analytics' }}
        </button>
      </div>
      <div class="grid grid-cols-3 gap-4">
        <div v-for="p in programs.filter(p => p.livePassRate != null)" :key="p.id" class="card">
          <div class="flex items-center justify-between mb-3">
            <div class="text-[13px] font-semibold text-slate-800 truncate pr-2">{{ p.name }}</div>
            <span class="text-[11px] shrink-0 px-1.5 py-0.5 rounded" :class="categoryBg(p.category) + ' text-white'">{{ p.category }}</span>
          </div>
          <div class="grid grid-cols-3 gap-2 mb-3">
            <div class="text-center bg-slate-50 rounded-lg py-2">
              <div class="text-[16px] font-bold text-slate-800">{{ p.enrolledCount }}</div>
              <div class="text-[10px] text-slate-400">Enrolled</div>
            </div>
            <div class="text-center bg-slate-50 rounded-lg py-2">
              <div class="text-[16px] font-bold" :class="(p.livePassRate ?? 0) >= 80 ? 'text-emerald-600' : 'text-red-500'">{{ p.livePassRate ?? '—' }}%</div>
              <div class="text-[10px] text-slate-400">Pass Rate</div>
            </div>
            <div class="text-center bg-slate-50 rounded-lg py-2">
              <div class="text-[16px] font-bold text-blue-600">{{ p.liveAvgScore ?? '—' }}%</div>
              <div class="text-[10px] text-slate-400">Avg Score</div>
            </div>
          </div>
          <div class="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full rounded-full transition-all" :class="(p.livePassRate ?? 0) >= 80 ? 'bg-emerald-500' : 'bg-red-400'" :style="`width:${p.livePassRate ?? 0}%`"/>
          </div>
          <div class="mt-2 text-[11px] text-slate-400 text-right">Passing threshold: {{ p.passing_score ?? 80 }}%</div>
        </div>
        <div v-if="!programs.filter(p => p.livePassRate != null).length" class="col-span-3 text-center py-10 text-slate-400">
          No completed training data yet. Data appears after employees complete courses.
        </div>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════
         TAB: INTEGRATIONS (Audit / CAPA triggers)
    ══════════════════════════════════════════════════════════ -->
    <div v-else-if="activeTab === 'integrations'" class="space-y-4">
      <div class="card">
        <h3 class="card-title">Audit Finding → Training Trigger</h3>
        <p class="text-[12.5px] text-slate-500 mb-4">When an audit finding reveals a knowledge gap, auto-assign retraining to affected employees.</p>
        <div class="space-y-3">
          <div>
            <label class="qms-label">Select Training Program</label>
            <select v-model="triggerProgramId" class="qms-select w-full">
              <option value="">— Choose program —</option>
              <option v-for="p in programs" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </div>
          <div>
            <label class="qms-label">Employee IDs (comma-separated UUIDs)</label>
            <textarea v-model="triggerEmployeeIds" class="qms-input resize-none" rows="2" placeholder="uuid1, uuid2, uuid3..." />
          </div>
          <div>
            <label class="qms-label">Context (audit finding or CAPA title)</label>
            <input v-model="triggerContext" class="qms-input" placeholder="e.g. GMP audit finding — temperature records incomplete" />
          </div>
          <button class="btn-primary text-[13px]" :disabled="triggering" @click="handleTriggerTraining">
            {{ triggering ? 'Assigning...' : '⚡ Assign Retraining' }}
          </button>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Automation Rules Status</h3>
        <div class="grid grid-cols-2 gap-3 mt-3">
          <div v-for="rule in automationStatus" :key="rule.name" class="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div class="w-2.5 h-2.5 rounded-full mt-1 shrink-0" :class="rule.active ? 'bg-emerald-400' : 'bg-slate-300'"></div>
            <div>
              <div class="text-[12.5px] font-semibold text-slate-700">{{ rule.name }}</div>
              <div class="text-[11.5px] text-slate-400 mt-0.5">{{ rule.description }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════════════
         MODALS (reused from original + new quiz modal)
    ═══════════════════════════════════════════════════════ -->

    <!-- Assign Record -->
    <QmsModal v-model="showAddRecord" title="Assign Training" :max-width="520">
      <div class="space-y-4">
        <div>
          <label class="qms-label">Program *</label>
          <select v-model="addRecordForm.program_id" class="qms-select w-full">
            <option value="">— Choose a program —</option>
            <option v-for="p in programs" :key="p.id" :value="p.id">{{ p.name }} ({{ p.category }})</option>
          </select>
        </div>
        <div>
          <label class="qms-label">Employee *</label>
          <select v-model="addRecordForm.employee_id" class="qms-select w-full">
            <option value="">— Select employee —</option>
            <option v-for="p in profilesList" :key="p.id" :value="p.id">
              {{ p.full_name }} ({{ p.role ?? 'No role' }})
            </option>
          </select>
          <p v-if="!profilesList.length" class="text-[11px] text-amber-600 mt-1">Loading employees... If empty, check profiles table has data.</p>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div><label class="qms-label">Status</label>
            <select v-model="addRecordForm.status" class="qms-select w-full">
              <option value="not_started">Not Started</option><option value="in_progress">In Progress</option><option value="completed">Completed</option>
            </select>
          </div>
          <div><label class="qms-label">Score (%)</label><input v-model="addRecordForm.score" type="number" min="0" max="100" class="qms-input" /></div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div><label class="qms-label">Completed Date</label><input v-model="addRecordForm.completed_date" type="date" class="qms-input" /></div>
          <div><label class="qms-label">Expiry Date</label><input v-model="addRecordForm.expiry_date" type="date" class="qms-input" /></div>
        </div>
        <div v-if="addRecordError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg">{{ addRecordError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showAddRecord = false">Cancel</button>
        <button class="btn-primary" :disabled="savingRecord" @click="handleAddRecord">{{ savingRecord ? 'Saving...' : 'Assign Training' }}</button>
      </template>
    </QmsModal>

    <!-- Create/Edit Program -->
    <QmsModal v-model="showCreateProgram" :title="selectedProgram ? `Edit: ${selectedProgram.name}` : 'New Training Program'" :max-width="540">
      <div class="space-y-4">
        <div><label class="qms-label">Program Name *</label><input v-model="programForm.name" class="qms-input" /></div>
        <div class="grid grid-cols-2 gap-4">
          <div><label class="qms-label">Category</label>
            <select v-model="programForm.category" class="qms-select w-full">
              <option>Compliance</option><option>Food Safety</option><option>Quality</option><option>Operations</option><option>Health & Safety</option><option>Leadership</option>
            </select>
          </div>
          <div><label class="qms-label">Duration (hours)</label><input v-model="programForm.duration_hours" type="number" class="qms-input" /></div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div><label class="qms-label">Passing Score (%)</label><input v-model="programForm.passing_score" type="number" class="qms-input" /></div>
          <div><label class="qms-label">Valid For (months)</label><input v-model="programForm.valid_for_months" type="number" class="qms-input" /></div>
        </div>
        <div class="flex items-center gap-3">
          <input id="mandatory" v-model="programForm.is_mandatory" type="checkbox" class="w-4 h-4 rounded accent-blue-600" />
          <label for="mandatory" class="text-[13px] font-medium text-slate-700 cursor-pointer">Mandatory for all employees</label>
        </div>
        <div><label class="qms-label">Description</label><textarea v-model="programForm.description" class="qms-input resize-none" rows="2" /></div>
        <div v-if="programError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg">{{ programError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreateProgram = false">Cancel</button>
        <button class="btn-primary" :disabled="savingProgram" @click="selectedProgram ? handleSaveProgram() : handleCreateProgram()">
          {{ savingProgram ? 'Saving...' : selectedProgram ? 'Save Changes' : 'Create Program' }}
        </button>
      </template>
    </QmsModal>

    <!-- Edit Record -->
    <QmsModal v-if="selectedRecord" v-model="showEditRecord" title="Update Training Record" :max-width="480">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-slate-50 rounded-xl px-4 py-3"><p class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-1">Program</p><p class="text-[13px] font-semibold text-slate-700">{{ selectedRecord.program?.name ?? '—' }}</p></div>
          <div class="bg-slate-50 rounded-xl px-4 py-3"><p class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-1">Employee</p><p class="text-[13px] font-semibold text-slate-700">{{ recordEmployee?.full_name ?? '—' }}</p></div>
        </div>
        <div><label class="qms-label">Status</label>
          <select v-model="recordForm.status" class="qms-select w-full">
            <option value="not_started">Not Started</option><option value="in_progress">In Progress</option><option value="completed">Completed</option><option value="expired">Expired</option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div><label class="qms-label">Score (%)</label><input v-model="recordForm.score" type="number" min="0" max="100" class="qms-input" /></div>
          <div><label class="qms-label">Completed Date</label><input v-model="recordForm.completed_date" type="date" class="qms-input" /></div>
        </div>
        <div><label class="qms-label">Expiry Date</label><input v-model="recordForm.expiry_date" type="date" class="qms-input" /></div>
        <div><label class="qms-label">Notes</label><textarea v-model="recordForm.notes" class="qms-input resize-none" rows="2" /></div>
        <div v-if="recordError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg">{{ recordError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showEditRecord = false">Cancel</button>
        <button class="btn-primary" :disabled="savingRecord" @click="handleSaveRecord">{{ savingRecord ? 'Saving...' : 'Save Changes' }}</button>
      </template>
    </QmsModal>

    <!-- Add Matrix Rule -->
    <QmsModal v-model="showAddMatrixRule" title="Add Training Matrix Rule" :max-width="480">
      <div class="space-y-4">
        <div><label class="qms-label">Role *</label>
          <input v-model="matrixForm.role" class="qms-input" placeholder="e.g. qa_manager, technician, operator" />
        </div>
        <div><label class="qms-label">Department (optional)</label><input v-model="matrixForm.department" class="qms-input" placeholder="Leave blank for all departments" /></div>
        <div><label class="qms-label">Required Program *</label>
          <select v-model="matrixForm.program_id" class="qms-select w-full">
            <option value="">— Choose program —</option>
            <option v-for="p in programs" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </div>
        <div><label class="qms-label">Must complete within (days)</label><input v-model="matrixForm.due_within_days" type="number" class="qms-input" placeholder="30" /></div>
        <div v-if="matrixError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg">{{ matrixError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showAddMatrixRule = false">Cancel</button>
        <button class="btn-primary" :disabled="savingMatrix" @click="handleAddMatrixRule">{{ savingMatrix ? 'Saving...' : 'Add Rule' }}</button>
      </template>
    </QmsModal>

    <!-- Quiz Manager Modal -->
    <QmsModal v-if="quizProgram" v-model="showQuizManager" :title="`Quiz — ${quizProgram?.name}`" :max-width="640">
      <div class="space-y-4">
        <div v-if="!currentQuiz" class="text-center py-8">
          <div class="text-[32px] mb-2">📝</div>
          <p class="text-[13.5px] font-semibold text-slate-700 mb-3">No quiz configured for this program</p>
          <button class="btn-primary" @click="handleCreateQuiz">Create Quiz</button>
        </div>
        <template v-else>
          <div class="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-xl">
            <div>
              <div class="text-[13px] font-semibold text-blue-800">{{ currentQuiz.title }}</div>
              <div class="text-[12px] text-blue-600">Passing: {{ currentQuiz.passing_score }}% · {{ currentQuiz.questions?.length ?? 0 }} questions · {{ currentQuiz.attempts_allowed }} attempts</div>
            </div>
          </div>
          <!-- Questions list -->
          <div class="space-y-2 max-h-[300px] overflow-y-auto">
            <div v-for="(q, i) in currentQuiz.questions ?? []" :key="q.id" class="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div class="text-[12.5px] font-semibold text-slate-700 mb-2">{{ i+1 }}. {{ q.question }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <div v-for="(opt, oi) in q.options" :key="oi" class="text-[11.5px] px-2 py-1 rounded" :class="oi === q.correct ? 'bg-emerald-100 text-emerald-700 font-semibold' : 'bg-white border border-slate-200 text-slate-600'">
                  {{ String.fromCharCode(65+oi) }}. {{ opt }}
                </div>
              </div>
            </div>
          </div>
          <!-- Add question form -->
          <div class="p-3 border border-dashed border-blue-300 rounded-xl space-y-2">
            <div class="text-[12px] font-semibold text-slate-600 mb-2">Add Question</div>
            <input v-model="newQuestion.question" class="qms-input text-[13px]" placeholder="Question text..." />
            <div class="grid grid-cols-2 gap-2">
              <input v-for="(_, i) in newQuestion.options" :key="i" v-model="newQuestion.options[i]" class="qms-input text-[12px]" :placeholder="`Option ${String.fromCharCode(65+i)}`" />
            </div>
            <div class="flex items-center gap-2">
              <label class="text-[12px] text-slate-500">Correct answer:</label>
              <select v-model="newQuestion.correct" class="qms-select text-[12px] w-20">
                <option :value="0">A</option><option :value="1">B</option><option :value="2">C</option><option :value="3">D</option>
              </select>
              <button class="btn-primary text-[12px] py-1 px-3 ml-auto" :disabled="addingQuestion" @click="handleAddQuestion">{{ addingQuestion ? 'Adding...' : '+ Add' }}</button>
            </div>
          </div>
        </template>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showQuizManager = false">Done</button>
      </template>
    </QmsModal>

    <!-- ═══════════════════════════════════════════════════════════════ -->
    <!-- MODAL: Materials Manager -->
    <!-- ═══════════════════════════════════════════════════════════════ -->
    <QmsModal v-if="materialsProgram" v-model="showProgramMaterials" :title="`Materials — ${materialsProgram?.name}`" :max-width="700">
      <div class="space-y-5">
        <div v-if="materialsList.length > 0" class="space-y-2">
          <h4 class="text-[12.5px] font-semibold text-slate-600 uppercase tracking-wide">Current Materials ({{ materialsList.length }})</h4>
          <div v-for="(mat, i) in materialsList" :key="mat.id"
            class="flex items-center gap-3 px-4 py-3 border border-slate-200 rounded-xl hover:border-blue-200 transition-colors">
            <div class="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold text-white shrink-0" :class="matIconBg(mat.material_type)">
              {{ matIconLabel(mat.material_type) }}
            </div>
            <div class="flex-1 min-w-0">
              <div class="text-[13.5px] font-medium text-slate-700">{{ mat.title }}</div>
              <div class="text-[11.5px] text-slate-400 flex items-center gap-2 mt-0.5">
                <span class="capitalize">{{ mat.material_type }}</span>
                <span v-if="mat.file_name">· {{ mat.file_name }}</span>
                <span v-if="mat.is_required" class="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded text-[10px] font-semibold">Required</span>
              </div>
            </div>
            <button class="text-red-400 hover:text-red-600" @click="handleDeleteMaterial(mat)">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
            </button>
          </div>
        </div>
        <div v-else class="py-6 text-center text-slate-400 text-[13px] border border-dashed border-slate-200 rounded-xl">
          No materials yet — add some below
        </div>
        <hr class="border-slate-100" />
        <div>
          <h4 class="text-[12.5px] font-semibold text-slate-600 uppercase tracking-wide mb-3">Add New Material</h4>
          <div class="space-y-3">
            <div class="grid grid-cols-2 gap-3">
              <div><label class="qms-label">Title *</label><input v-model="newMat.title" class="qms-input" placeholder="e.g. GMP Introduction Video" /></div>
              <div><label class="qms-label">Type</label>
                <select v-model="newMat.material_type" class="qms-select w-full" @change="newMat.video_url = ''; newMat.external_url = ''">
                  <option value="document">📄 Document</option>
                  <option value="video">🎬 Video (YouTube/Vimeo)</option>
                  <option value="presentation">📊 Presentation</option>
                  <option value="link">🔗 External Link</option>
                  <option value="quiz">📝 Quiz</option>
                </select>
              </div>
            </div>
            <div v-if="newMat.material_type === 'video'">
              <label class="qms-label">Video URL</label>
              <input v-model="newMat.video_url" class="qms-input" placeholder="https://www.youtube.com/watch?v=..." />
            </div>
            <div v-if="newMat.material_type === 'link'">
              <label class="qms-label">External URL</label>
              <input v-model="newMat.external_url" class="qms-input" placeholder="https://..." />
            </div>
            <div v-if="['document','presentation'].includes(newMat.material_type)">
              <label class="qms-label">Upload File</label>
              <!-- Upload zone -->
              <div
                class="border-2 border-dashed rounded-xl py-6 text-center cursor-pointer transition-colors"
                :class="matUploadState === 'uploading' ? 'border-blue-300 bg-blue-50' : matUploadState === 'done' ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'"
                @click="matUploadState !== 'uploading' && $refs.matFileInput.click()"
                @dragover.prevent
                @drop.prevent="handleMatDrop($event)">
                <!-- Done state -->
                <div v-if="matUploadState === 'done'" class="flex items-center justify-center gap-3 px-4">
                  <svg class="w-5 h-5 text-emerald-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  <span class="text-[13px] font-medium text-emerald-700 truncate">{{ newMat.file_name }}</span>
                  <button class="text-slate-400 hover:text-red-500 ml-2 shrink-0" @click.stop="clearMatUpload()">✕</button>
                </div>
                <!-- Uploading state -->
                <div v-else-if="matUploadState === 'uploading'" class="space-y-2 px-4">
                  <div class="text-[12.5px] text-blue-600 font-medium">Uploading... {{ matUploadProgress }}%</div>
                  <div class="w-40 h-1.5 bg-blue-100 rounded-full mx-auto overflow-hidden">
                    <div class="h-full bg-blue-500 rounded-full transition-all" :style="`width:${matUploadProgress}%`"/>
                  </div>
                </div>
                <!-- Idle state -->
                <div v-else>
                  <svg class="w-8 h-8 mx-auto mb-2 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  <p class="text-[12.5px] text-slate-500"><span class="text-blue-600 font-medium">Click to upload</span> or drag & drop</p>
                  <p class="text-[11px] text-slate-400 mt-1">PDF, Word, Excel, PowerPoint — up to 50MB</p>
                </div>
              </div>
              <input ref="matFileInput" type="file" class="hidden"
                :accept="newMat.material_type === 'presentation' ? '.ppt,.pptx,.pdf,.key' : '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt'"
                @change="handleMatFileSelect($event)" />
              <p v-if="matUploadError" class="text-[12px] text-red-500 mt-1">{{ matUploadError }}</p>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div><label class="qms-label">Description</label><input v-model="newMat.description" class="qms-input" placeholder="Brief description..." /></div>
              <div class="flex items-end pb-1">
                <div class="flex items-center gap-2 mt-6">
                  <input id="matreq" v-model="newMat.is_required" type="checkbox" class="w-4 h-4 rounded accent-amber-600" />
                  <label for="matreq" class="text-[13px] text-slate-700 cursor-pointer">Required to complete</label>
                </div>
              </div>
            </div>
            <div v-if="matError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ matError }}</div>
            <button class="btn-primary w-full" :disabled="addingMat" @click="handleAddMaterial">
              {{ addingMat ? 'Adding...' : '+ Add Material' }}
            </button>
          </div>
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showProgramMaterials = false">Done</button>
      </template>
    </QmsModal>

    <!-- ═══════════════════════════════════════════════════════════════ -->
    <!-- MODAL: Employee Material Viewer -->
    <!-- ═══════════════════════════════════════════════════════════════ -->
    <Teleport to="body">
      <div v-if="showViewer" class="fixed inset-0 z-[200] flex items-stretch" style="background:rgba(0,0,0,0.72)" @click.self="showViewer = false">
        <div class="bg-white w-full max-w-4xl mx-auto my-6 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div class="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
            <div>
              <div class="text-[15px] font-bold text-slate-800">{{ viewerCourse?.program?.name }}</div>
              <div class="text-[12px] text-slate-400 mt-0.5">{{ viewerEmployee?.full_name }} · {{ viewerAcks.filter(a => a.acknowledged).length }}/{{ viewerMaterials.length }} acknowledged</div>
            </div>
            <button class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100" @click="showViewer = false">✕</button>
          </div>
          <div class="flex flex-1 min-h-0">
            <div class="w-64 border-r border-slate-200 overflow-y-auto shrink-0 p-3 space-y-1">
              <button v-for="mat in viewerMaterials" :key="mat.id"
                class="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-colors"
                :class="viewerActive?.id === mat.id ? 'bg-blue-50 border border-blue-200' : 'hover:bg-slate-50'"
                @click="viewerActive = mat">
                <div class="w-7 h-7 rounded-lg flex items-center justify-center text-[9px] font-bold text-white shrink-0" :class="matIconBg(mat.material_type)">{{ matIconLabel(mat.material_type) }}</div>
                <div class="flex-1 min-w-0">
                  <div class="text-[12.5px] font-medium text-slate-700 truncate">{{ mat.title }}</div>
                  <div class="text-[11px] text-slate-400 capitalize">{{ mat.material_type }}</div>
                </div>
                <svg v-if="isAcknowledged(mat.id)" class="w-4 h-4 text-emerald-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              </button>
            </div>
            <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
              <div v-if="!viewerActive" class="flex-1 flex items-center justify-center text-slate-400 text-[13.5px]">Select a material to begin</div>
              <div v-else class="flex flex-col flex-1">
                <div class="px-6 py-4 border-b border-slate-100 shrink-0">
                  <div class="text-[14.5px] font-semibold text-slate-800">{{ viewerActive.title }}</div>
                  <div class="text-[12px] text-slate-400 mt-0.5 capitalize">{{ viewerActive.material_type }}</div>
                </div>
                <div class="flex-1 overflow-auto p-6">
                  <div v-if="viewerActive.material_type === 'video' && viewerActive.video_url" class="aspect-video w-full rounded-xl overflow-hidden bg-black">
                    <iframe :src="embedUrl(viewerActive.video_url)" class="w-full h-full border-0" allowfullscreen></iframe>
                  </div>
                  <div v-else-if="viewerActive.material_type === 'link'" class="flex flex-col items-center justify-center py-16 gap-4">
                    <a :href="viewerActive.external_url" target="_blank" rel="noopener" class="btn-primary">Open External Link →</a>
                  </div>
                  <div v-else-if="viewerActive.file_path && viewerSignedUrl">
                    <iframe v-if="viewerActive.file_type?.includes('pdf')" :src="viewerSignedUrl" class="w-full rounded-lg" style="height:480px" />
                    <div v-else class="flex flex-col items-center justify-center py-16 gap-4">
                      <p class="text-[14px] font-semibold text-slate-700">{{ viewerActive.file_name }}</p>
                      <button class="btn-primary" @click="downloadMaterial(viewerActive)">↓ Download File</button>
                    </div>
                  </div>
                  <div v-else class="flex items-center justify-center py-16 text-slate-400 text-[13.5px]">No preview available</div>
                </div>
                <div class="px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                  <div v-if="isAcknowledged(viewerActive.id)" class="flex items-center gap-3 py-2.5 px-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <svg class="w-5 h-5 text-emerald-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                    <span class="text-[13.5px] font-semibold text-emerald-800">Acknowledged</span>
                  </div>
                  <div v-else class="flex items-center justify-between gap-4">
                    <p class="text-[12.5px] text-slate-500">Confirm you have reviewed this material</p>
                    <button class="btn-primary flex items-center gap-2" :disabled="acknowledging" @click="handleAcknowledge">
                      <svg v-if="!acknowledging" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                      {{ acknowledging ? 'Saving...' : 'Mark Acknowledged' }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Quick Assign modal -->
    <QmsModal v-if="quickAssignEmp" v-model="showQuickAssign" :title="`Assign Training — ${quickAssignEmp?.full_name}`" :max-width="440">
      <div class="space-y-3">
        <div v-if="missingTrainingForEmployee(quickAssignEmp).length" class="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[12.5px] text-amber-700">
          <span class="font-semibold">Required by matrix:</span>
          <div class="mt-1 space-y-1">
            <div v-for="m in missingTrainingForEmployee(quickAssignEmp)" :key="m.id" class="flex items-center gap-2">
              <input type="checkbox" :value="m.program_id" v-model="quickAssignSelected" class="w-3.5 h-3.5 rounded" />
              <span>{{ m.program?.name }}</span>
            </div>
          </div>
        </div>
        <div>
          <label class="qms-label">Or choose any program</label>
          <select v-model="quickAssignProgramId" class="qms-select w-full">
            <option value="">— Choose —</option>
            <option v-for="p in programs" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showQuickAssign = false">Cancel</button>
        <button class="btn-primary" :disabled="savingRecord" @click="handleQuickAssign">Assign</button>
      </template>
    </QmsModal>

  </div>
</template>

<script setup lang="ts">
// @ts-nocheck
useHead({ title: 'Training — QMS Pro' })
const fmt = useFormatters()
const supabase = useSupabaseClient() as any
const user = useSupabaseUser()

const {
  employees, programs, expiring, matrix, atRisk,
  notifications, effectiveness, loading, stats,
  can, fetchAll, fetchPrograms, fetchMatrix, fetchNotifications,
  scoreEmployeeRisk, scoreAllEmployees,
  runTrainingAutomation, addMatrixRule, removeMatrixRule,
  missingTrainingForEmployee, matrixForRole,
  fetchQuiz, createQuiz, addQuestion, submitQuizAttempt,
  triggerTrainingFromAuditFinding, triggerTrainingFromCAPA,
  computeEffectiveness,
  fetchMaterials, fetchAcknowledgments, acknowledgeMaterial,
  addMaterial, deleteMaterial, getSignedUrl,
  markNotificationRead, sendNotification,
  riskColor, riskBarColor, notifIcon,
} = useTraining()

// ── State ──────────────────────────────────────────────────────
const activeTab         = ref('employees')
const empSearch         = ref('')
const filterCompliance  = ref('')
const filterDept        = ref('')
const showNotifDrawer   = ref(false)
const automating        = ref(false)
const scoringRisk       = ref(false)
const computingEffectiveness = ref(false)
const triggering        = ref(false)
const empRiskDetails    = ref({})
const today             = new Date().toISOString().split('T')[0]

// Matrix
const showAddMatrixRule = ref(false)
const savingMatrix      = ref(false)
const matrixError       = ref('')
const matrixForm        = reactive({ role: '', department: '', program_id: '', due_within_days: 30 })

// Assign record
const showAddRecord   = ref(false)
const savingRecord    = ref(false)
const addRecordError  = ref('')
const addRecordForm   = reactive({ program_id: '', employee_id: '', status: 'not_started', score: '', completed_date: '', expiry_date: '' })
const profilesList    = ref([])  // for employee dropdown

// Program modal
const showCreateProgram = ref(false)
const savingProgram   = ref(false)
const programError    = ref('')
const selectedProgram = ref(null)
const programForm     = reactive({ name: '', category: 'Compliance', duration_hours: '', description: '', passing_score: 80, valid_for_months: 12, is_mandatory: false })

// Edit record
const showEditRecord  = ref(false)
const selectedRecord  = ref(null)
const recordEmployee  = ref(null)
const recordForm      = reactive({ status: '', score: 0, completed_date: '', expiry_date: '', notes: '' })
const recordError     = ref('')

// Quiz
const showQuizManager  = ref(false)
const quizProgram      = ref(null)
const currentQuiz      = ref(null)
const addingQuestion   = ref(false)
const newQuestion      = reactive({ question: '', options: ['', '', '', ''], correct: 0 })

// Quick assign
const showQuickAssign      = ref(false)
const quickAssignEmp       = ref(null)
const quickAssignSelected  = ref([])
const quickAssignProgramId = ref('')

// Integration
const triggerProgramId   = ref('')
const triggerEmployeeIds = ref('')
const triggerContext     = ref('')

// Materials
const showProgramMaterials = ref(false)
const materialsProgram     = ref(null)
const materialsList        = ref([])
const addingMat            = ref(false)
const matError             = ref('')
const downloading          = ref(false)
const matUploadState       = ref('idle')   // 'idle' | 'uploading' | 'done'
const matUploadProgress    = ref(0)
const matUploadError       = ref('')
const newMat               = reactive({ title: '', material_type: 'document', video_url: '', external_url: '', file_path: '', file_name: '', file_size: 0, file_type: '', description: '', is_required: true })

// ── Computed ────────────────────────────────────────────────────
const unreadNotifs = computed(() => notifications.value.filter(n => !n.is_read).length)

const departments = computed(() => {
  const d = new Set(employees.value.map(e => e.department).filter(Boolean))
  return Array.from(d)
})

const filteredEmployees = computed(() => {
  let list = employees.value
  if (empSearch.value) {
    const s = empSearch.value.toLowerCase()
    list = list.filter(e => e.full_name?.toLowerCase().includes(s) || e.role?.toLowerCase().includes(s))
  }
  if (filterDept.value)  list = list.filter(e => e.department === filterDept.value)
  if (filterCompliance.value === 'compliant')     list = list.filter(e => e.isCompliant)
  if (filterCompliance.value === 'non-compliant') list = list.filter(e => !e.isCompliant)
  if (filterCompliance.value === 'expiring')      list = list.filter(e => e.expiringSoon > 0)
  if (filterCompliance.value === 'blocked')       list = list.filter(e => e.isBlocked)
  return list
})

const tabs = computed(() => [
  { label: 'Employee Training',  value: 'employees'     },
  { label: '🤖 AI At-Risk',      value: 'atrisk',        badge: stats.value.atRisk > 0 ? stats.value.atRisk : null, badgeClass: 'bg-orange-100 text-orange-700' },
  { label: 'Programs',           value: 'programs'      },
  { label: 'Training Matrix',    value: 'matrix'        },
  { label: 'Expiring',           value: 'expiring',      badge: stats.value.expiringSoon > 0 ? stats.value.expiringSoon : null, badgeClass: 'bg-red-100 text-red-600' },
  { label: 'Analytics',          value: 'analytics'     },
  { label: 'Integrations',       value: 'integrations'  },
])

const automationStatus = [
  { name: 'Auto-assign mandatory training', description: 'Assigns programs based on training matrix rules', active: true },
  { name: 'Expiry reminders (30 day)',       description: 'Notifies employees 30 days before expiry',        active: true },
  { name: 'Escalation (7 days)',             description: 'Escalates to manager when 7 days remain',         active: true },
  { name: 'Block non-compliant',             description: 'Blocks access when mandatory cert expires',       active: true },
]

// ── Helpers ─────────────────────────────────────────────────────
function daysUntil(d) {
  if (!d) return 9999
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000)
}
function complianceBarColor(emp) {
  if (emp.compliancePct === 100 && !emp.hasExpired) return 'bg-emerald-500'
  if (emp.compliancePct >= 60) return 'bg-amber-400'
  return 'bg-red-400'
}
function categoryBg(cat) {
  const m = { 'Compliance':'bg-blue-600','Food Safety':'bg-emerald-600','Quality':'bg-violet-600','Operations':'bg-orange-500','Health & Safety':'bg-red-500','Leadership':'bg-slate-600' }
  return m[cat] ?? 'bg-slate-500'
}
function notifBg(type) {
  const m = { expiry_7d:'bg-red-50 border-red-200', expiry_30d:'bg-amber-50 border-amber-200', overdue:'bg-red-50 border-red-300', assigned:'bg-blue-50 border-blue-200', escalation:'bg-red-100 border-red-400', completed:'bg-emerald-50 border-emerald-200' }
  return m[type] ?? 'bg-slate-50 border-slate-200'
}

// ── Actions ─────────────────────────────────────────────────────
async function runAutomation() {
  automating.value = true
  await runTrainingAutomation()
  await fetchAll()
  automating.value = false
}

async function runRiskScoring() {
  scoringRisk.value = true
  for (const emp of employees.value) {
    const result = await scoreEmployeeRisk(emp)
    empRiskDetails.value[emp.id] = result
  }
  await fetchAll()
  scoringRisk.value = false
}

async function computeAllEffectiveness() {
  computingEffectiveness.value = true
  for (const p of programs.value) await computeEffectiveness(p.id)
  await fetchPrograms()
  computingEffectiveness.value = false
}

async function loadProfiles() {
  if (profilesList.value.length) return  // already loaded
  const { data } = await supabase.from('profiles').select('id, full_name, role, department').order('full_name')
  profilesList.value = (data ?? [])
}

async function handleAddRecord() {
  if (!addRecordForm.program_id || !addRecordForm.employee_id) { addRecordError.value = 'Program and Employee ID required'; return }
  savingRecord.value = true; addRecordError.value = ''
  try {
    const { error } = await supabase.from('training_records').insert({
      program_id: addRecordForm.program_id, employee_id: addRecordForm.employee_id,
      status: addRecordForm.status,
      score: addRecordForm.score ? Number(addRecordForm.score) : null,
      completed_date: addRecordForm.completed_date || null,
      expiry_date: addRecordForm.expiry_date || null,
    })
    if (error) throw error
    await fetchAll(); showAddRecord.value = false
  } catch (e) { addRecordError.value = e.message } finally { savingRecord.value = false }
}

function openCreateProgram() {
  selectedProgram.value = null
  Object.assign(programForm, { name:'', category:'Compliance', duration_hours:'', description:'', passing_score:80, valid_for_months:12, is_mandatory:false })
  programError.value = ''; showCreateProgram.value = true
}
function openProgram(p) {
  selectedProgram.value = p
  Object.assign(programForm, { name:p.name, category:p.category, duration_hours:p.duration_hours??'', description:p.description??'', passing_score:p.passing_score??80, valid_for_months:p.valid_for_months??12, is_mandatory:p.is_mandatory??false })
  programError.value = ''; showCreateProgram.value = true
}
async function handleCreateProgram() {
  if (!programForm.name) { programError.value = 'Name required'; return }
  savingProgram.value = true; programError.value = ''
  try {
    const { error } = await supabase.from('training_programs').insert({ name:programForm.name, category:programForm.category, duration_hours:Number(programForm.duration_hours)||null, description:programForm.description||null, passing_score:Number(programForm.passing_score)||80, valid_for_months:Number(programForm.valid_for_months)||12, is_mandatory:programForm.is_mandatory })
    if (error) throw error
    await fetchAll(); showCreateProgram.value = false
  } catch (e) { programError.value = e.message } finally { savingProgram.value = false }
}
async function handleSaveProgram() {
  savingProgram.value = true; programError.value = ''
  try {
    const { error } = await supabase.from('training_programs').update({ name:programForm.name, category:programForm.category, duration_hours:Number(programForm.duration_hours)||null, description:programForm.description||null, passing_score:Number(programForm.passing_score)||80, valid_for_months:Number(programForm.valid_for_months)||12, is_mandatory:programForm.is_mandatory }).eq('id', selectedProgram.value.id)
    if (error) throw error
    await fetchAll(); showCreateProgram.value = false
  } catch (e) { programError.value = e.message } finally { savingProgram.value = false }
}

function openRecord(r, emp) {
  selectedRecord.value = r; recordEmployee.value = emp
  Object.assign(recordForm, { status:r.status, score:r.score??0, completed_date:r.completed_date??'', expiry_date:r.expiry_date??'', notes:r.notes??'' })
  recordError.value = ''; showEditRecord.value = true
}
async function handleSaveRecord() {
  savingRecord.value = true; recordError.value = ''
  try {
    const { error } = await supabase.from('training_records').update({ status:recordForm.status, score:recordForm.score?Number(recordForm.score):null, completed_date:recordForm.completed_date||null, expiry_date:recordForm.expiry_date||null, notes:recordForm.notes||null }).eq('id', selectedRecord.value.id)
    if (error) throw error
    await fetchAll(); showEditRecord.value = false
  } catch (e) { recordError.value = e.message } finally { savingRecord.value = false }
}

async function handleAddMatrixRule() {
  if (!matrixForm.role || !matrixForm.program_id) { matrixError.value = 'Role and program required'; return }
  savingMatrix.value = true; matrixError.value = ''
  try {
    await addMatrixRule({ role:matrixForm.role, department:matrixForm.department||undefined, program_id:matrixForm.program_id, due_within_days:Number(matrixForm.due_within_days)||30 })
    showAddMatrixRule.value = false; Object.assign(matrixForm, { role:'', department:'', program_id:'', due_within_days:30 })
  } catch (e) { matrixError.value = e.message } finally { savingMatrix.value = false }
}

function openQuickAssign(emp) {
  quickAssignEmp.value = emp; quickAssignSelected.value = []; quickAssignProgramId.value = ''
  showQuickAssign.value = true
}
async function handleQuickAssign() {
  savingRecord.value = true
  const toAssign = [...quickAssignSelected.value, quickAssignProgramId.value].filter(Boolean)
  for (const pid of toAssign) {
    await supabase.from('training_records').insert({ program_id:pid, employee_id:quickAssignEmp.value.id, status:'not_started', auto_assigned:false }).catch(() => {})
  }
  await fetchAll(); showQuickAssign.value = false; savingRecord.value = false
}

function quickEnroll(p) {
  quickAssignEmp.value = null
  showAddRecord.value = true
  addRecordForm.program_id = p.id
  addRecordForm.employee_id = ''
  // Load profiles when opening
  loadProfiles()
}

async function openQuizManager(p) {
  quizProgram.value = p
  currentQuiz.value = null
  addingQuestion.value = false
  Object.assign(newQuestion, { question:'', options:['','','',''], correct:0 })
  currentQuiz.value = await fetchQuiz(p.id)
  showQuizManager.value = true
}
async function handleCreateQuiz() {
  if (!quizProgram.value) return
  try {
    const q = await createQuiz(quizProgram.value.id, {
      title: `${quizProgram.value.name} Assessment`,
      passing_score: quizProgram.value.passing_score ?? 80,
      attempts_allowed: 3,
    })
    if (q) currentQuiz.value = { ...q, questions: [] }
    else {
      // Fallback: re-fetch after create
      await new Promise(r => setTimeout(r, 300))
      currentQuiz.value = await fetchQuiz(quizProgram.value.id)
    }
  } catch (e) { console.error('Quiz create error:', e) }
}
async function handleAddQuestion() {
  if (!newQuestion.question) return
  const opts = newQuestion.options.filter(o => o.trim())
  if (opts.length < 2) return
  addingQuestion.value = true
  try {
    await addQuestion(currentQuiz.value.id, {
      question: newQuestion.question,
      options: [...newQuestion.options],
      correct: newQuestion.correct
    })
    // Reload quiz to get updated questions
    currentQuiz.value = await fetchQuiz(quizProgram.value.id)
    Object.assign(newQuestion, { question:'', options:['','','',''], correct:0 })
  } catch (e) { console.error('Add question error:', e) }
  finally { addingQuestion.value = false }
}

async function handleTriggerTraining() {
  if (!triggerProgramId.value) return
  triggering.value = true
  const ids = triggerEmployeeIds.value.split(',').map(s => s.trim()).filter(Boolean)
  await triggerTrainingFromAuditFinding({ id:'manual', description:triggerContext.value, audit_title:triggerContext.value }, ids, triggerProgramId.value)
  triggerProgramId.value = ''; triggerEmployeeIds.value = ''; triggerContext.value = ''
  triggering.value = false
}

// Materials (delegating to original handlers - simplified)
async function openProgramMaterials(p) {
  materialsProgram.value = p
  materialsList.value = await fetchMaterials(p.id)
  Object.assign(newMat, { title:'', material_type:'document', video_url:'', external_url:'', file_path:'', file_name:'', file_size:0, file_type:'', description:'', is_required:true })
  matError.value = ''
  matUploadState.value = 'idle'
  matUploadProgress.value = 0
  matUploadError.value = ''
  showProgramMaterials.value = true
}

async function handleMatFileSelect(e) {
  const file = e.target.files?.[0]
  if (file) await uploadMatFile(file)
}
async function handleMatDrop(e) {
  const file = e.dataTransfer.files?.[0]
  if (file) await uploadMatFile(file)
}
function clearMatUpload() {
  matUploadState.value = 'idle'
  matUploadProgress.value = 0
  matUploadError.value = ''
  newMat.file_path = ''; newMat.file_name = ''; newMat.file_size = 0; newMat.file_type = ''
}
async function uploadMatFile(file) {
  matUploadState.value = 'uploading'
  matUploadProgress.value = 0
  matUploadError.value = ''
  try {
    // Sanitize filename
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const path = `${materialsProgram.value?.id ?? 'general'}/${Date.now()}_${safeName}`

    // Simulate progress (Supabase SDK doesn't emit progress events)
    const pi = setInterval(() => { if (matUploadProgress.value < 85) matUploadProgress.value += 15 }, 200)

    const { error } = await supabase.storage
      .from('training-materials')
      .upload(path, file, { contentType: file.type, upsert: false })

    clearInterval(pi)
    if (error) throw new Error(error.message)

    matUploadProgress.value = 100
    newMat.file_path = path
    newMat.file_name = file.name
    newMat.file_size = file.size
    newMat.file_type = file.type
    matUploadState.value = 'done'
  } catch (e) {
    matUploadError.value = e.message
    matUploadState.value = 'idle'
  }
}

async function handleAddMaterial() {
  if (!newMat.title) { matError.value = 'Title is required'; return }
  addingMat.value = true; matError.value = ''
  try {
    const payload = {
      title:         newMat.title,
      material_type: newMat.material_type,
      description:   newMat.description || null,
      is_required:   newMat.is_required,
      order_index:   materialsList.value.length + 1,
      video_url:     newMat.material_type === 'video'         ? newMat.video_url    : null,
      external_url:  newMat.material_type === 'link'          ? newMat.external_url : null,
      file_path:     ['document','presentation'].includes(newMat.material_type) && newMat.file_path ? newMat.file_path : null,
      file_name:     newMat.file_name || null,
    }
    await addMaterial(materialsProgram.value.id, payload)
    materialsList.value = await fetchMaterials(materialsProgram.value.id)
    Object.assign(newMat, { title:'', material_type:'document', video_url:'', external_url:'', file_path:'', file_name:'', file_size:0, file_type:'', description:'', is_required:true })
    matUploadState.value = 'idle'
    matUploadProgress.value = 0
  } catch (e) { matError.value = e.message }
  finally { addingMat.value = false }
}

async function handleDeleteMaterial(mat) {
  if (!confirm('Delete this material?')) return
  try {
    await deleteMaterial(mat)
    materialsList.value = materialsList.value.filter(m => m.id !== mat.id)
  } catch (e) { matError.value = e.message }
}

// Material icon helpers
function matIconBg(type) {
  const m = { document:'bg-red-500', video:'bg-pink-500', presentation:'bg-orange-500', link:'bg-blue-500', quiz:'bg-purple-600' }
  return m[type] ?? 'bg-slate-500'
}
function matIconLabel(type) {
  const m = { document:'PDF', video:'VID', presentation:'PPT', link:'URL', quiz:'QIZ' }
  return m[type] ?? 'DOC'
}
function embedUrl(url) {
  const yt = url?.match(/(?:youtu\.be\/|youtube\.com.*v=)([^&\s]+)/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`
  const vm = url?.match(/vimeo\.com\/(\d+)/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`
  return url
}
async function downloadMaterial(mat) {
  if (mat.file_path) {
    downloading.value = true
    try {
      const url = await getSignedUrl(mat.file_path, 3600)
      if (!url) throw new Error('Could not generate download link')
      const a = document.createElement('a'); a.href = url; a.download = mat.file_name ?? 'file'; a.target = '_blank'; document.body.appendChild(a); a.click(); setTimeout(() => document.body.removeChild(a), 500)
    } finally { downloading.value = false }
  } else if (mat.external_url) window.open(mat.external_url, '_blank')
  else if (mat.video_url) window.open(mat.video_url, '_blank')
}

// Viewer (kept minimal for length)
const showViewer = ref(false)
const viewerCourse = ref(null)
const viewerEmployee = ref(null)
const viewerMaterials = ref([])
const viewerAcks = ref([])
const viewerActive = ref(null)
const viewerSignedUrl = ref('')
const acknowledging = ref(false)
async function openMaterials(course, emp) {
  viewerCourse.value = course; viewerEmployee.value = emp
  viewerMaterials.value = await fetchMaterials(course.program?.id ?? course.program_id)
  viewerAcks.value = course.id ? await fetchAcknowledgments(course.id) : []
  viewerActive.value = viewerMaterials.value[0] ?? null
  if (viewerActive.value?.file_path) viewerSignedUrl.value = await getSignedUrl(viewerActive.value.file_path) ?? ''
  showViewer.value = true
}
watch(viewerActive, async (mat) => {
  viewerSignedUrl.value = ''
  if (mat?.file_path) viewerSignedUrl.value = await getSignedUrl(mat.file_path) ?? ''
})
function isAcknowledged(matId) { return viewerAcks.value.some(a => a.material_id === matId && a.acknowledged) }
async function handleAcknowledge() {
  if (!viewerActive.value || !viewerCourse.value || !user.value) return
  acknowledging.value = true
  try { await acknowledgeMaterial(viewerCourse.value.id, viewerActive.value.id, user.value.id); viewerAcks.value = await fetchAcknowledgments(viewerCourse.value.id) }
  finally { acknowledging.value = false }
}

onMounted(() => fetchAll())
</script>

<style scoped>
.qms-label { @apply block text-[12.5px] font-medium text-slate-600 mb-1.5; }
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>