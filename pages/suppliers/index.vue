<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Supplier Quality Management</h1>
        <p class="page-subtitle">Approved Supplier List, compliance tracking, risk management & CAPA integration</p>
      </div>
      <div class="flex items-center gap-2">
        <button class="btn-outline text-[13px] py-1.5 px-3" @click="openAlerts">
          <span v-if="alertCount > 0" class="inline-flex items-center gap-1.5">
            <span class="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            {{ alertCount }} Alert{{ alertCount !== 1 ? 's' : '' }}
          </span>
          <span v-else>Alerts</span>
        </button>
        <button class="btn-primary" @click="openCreate">
          <svg class="w-4 h-4 mr-1.5 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Supplier
        </button>
      </div>
    </div>

    <!-- KPIs -->
    <div class="grid grid-cols-5 gap-4 mb-6">
      <div class="card text-center py-4">
        <div class="text-[26px] font-bold text-blue-600">{{ stats.active }}</div>
        <div class="text-[12px] text-slate-500 mt-0.5">Active Suppliers</div>
        <div class="text-[11px] text-slate-400 mt-0.5">{{ stats.conditional }} conditional</div>
      </div>
      <div class="card text-center py-4">
        <div class="text-[26px] font-bold" :class="stats.avgQuality >= 90 ? 'text-emerald-600' : 'text-amber-500'">{{ stats.avgQuality }}%</div>
        <div class="text-[12px] text-slate-500 mt-0.5">Avg Quality Score</div>
        <div class="text-[11px] text-slate-400 mt-0.5">{{ stats.highRisk }} high-risk</div>
      </div>
      <div class="card text-center py-4">
        <div class="text-[26px] font-bold" :class="stats.rejectionRate > 5 ? 'text-red-500' : 'text-emerald-600'">{{ stats.rejectionRate }}%</div>
        <div class="text-[12px] text-slate-500 mt-0.5">Avg Rejection Rate</div>
      </div>
      <div class="card text-center py-4">
        <div class="text-[26px] font-bold text-amber-500">{{ stats.expiringCerts }}</div>
        <div class="text-[12px] text-slate-500 mt-0.5">Certs Expiring (90d)</div>
        <div class="text-[11px] text-slate-400 mt-0.5">{{ stats.auditsDue }} audits due</div>
      </div>
      <div class="card text-center py-4">
        <div class="text-[26px] font-bold text-red-500">{{ stats.openCapas }}</div>
        <div class="text-[12px] text-slate-500 mt-0.5">Open CAPAs</div>
        <div class="text-[11px] text-slate-400 mt-0.5">supplier-related</div>
      </div>
    </div>

    <!-- Risk Alert Banner -->
    <div v-if="highRiskSuppliers.length" class="mb-5 flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
      <svg class="w-5 h-5 text-red-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      <span class="text-[13px] text-red-700 font-medium">
        {{ highRiskSuppliers.length }} high-risk supplier{{ highRiskSuppliers.length !== 1 ? 's' : '' }} detected:
        {{ highRiskSuppliers.map((s: any) => s.name).join(', ') }}
      </span>
    </div>

    <!-- Chart -->
    <div class="card mb-5">
      <div class="flex items-center justify-between mb-3">
        <h3 class="card-title mb-0">Supplier Quality Scores</h3>
        <div class="flex items-center gap-3 text-[11.5px] text-slate-500">
          <span class="flex items-center gap-1"><span class="w-3 h-2 rounded bg-emerald-500 inline-block"></span>Quality Score</span>
          <span class="flex items-center gap-1"><span class="w-3 h-2 rounded bg-red-400 inline-block"></span>Risk Score</span>
        </div>
      </div>
      <div class="h-[200px]"><canvas ref="supplierChart"></canvas></div>
    </div>

    <!-- Tabs -->
    <div class="flex gap-1 p-1 bg-slate-100 rounded-xl mb-5 w-fit">
      <button v-for="t in tabs" :key="t.value"
        class="px-4 py-2 rounded-lg text-[13px] font-medium transition-all"
        :class="activeTab === t.value ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
        @click="activeTab = t.value">
        {{ t.label }}
        <span v-if="t.badge" class="ml-1.5 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{{ t.badge }}</span>
      </button>
    </div>

    <!-- ═══ TAB: ASL SCORECARDS ═══ -->
    <div v-if="activeTab === 'scorecards'" class="card">
      <div class="flex items-center justify-between mb-4">
        <h3 class="card-title mb-0">Approved Supplier List (ASL)</h3>
        <div class="flex items-center gap-2">
          <select v-model="filterStatus" class="qms-input text-[12.5px] py-1.5 w-36">
            <option value="">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="conditional">Conditional</option>
            <option value="suspended">Suspended</option>
            <option value="pending">Pending</option>
          </select>
          <select v-model="filterRisk" class="qms-input text-[12.5px] py-1.5 w-32">
            <option value="">All Risk</option>
            <option value="high">High Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="low">Low Risk</option>
          </select>
          <div class="relative">
            <input v-model="search" class="qms-input pl-8 w-[180px] text-[12.5px]" placeholder="Search suppliers..." />
            <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          </div>
          <button class="btn-outline text-[12.5px] py-1.5 px-3" @click="exportCSV">Export</button>
        </div>
      </div>
      <div v-if="loading" class="py-10 text-center text-slate-400">Loading suppliers...</div>
      <div v-else class="overflow-x-auto">
        <table class="qms-table">
          <thead><tr>
            <th>Supplier</th><th>Category</th><th>Risk</th><th>Quality</th>
            <th>Rejection</th><th>Status</th><th>Cert Expiry</th><th>Next Audit</th><th>Open CAPAs</th><th>Actions</th>
          </tr></thead>
          <tbody>
            <tr v-for="s in filteredSuppliers" :key="s.id"
              :class="getRiskClass(s) === 'high' ? 'bg-red-50/40' : ''">
              <td>
                <div class="flex items-center gap-2">
                  <div v-if="getRiskClass(s) === 'high'" class="w-2 h-2 rounded-full bg-red-500 shrink-0"></div>
                  <div>
                    <div class="font-semibold text-[13px]">{{ s.name }}</div>
                    <div class="text-[11px] text-slate-400 font-mono">{{ s.id }}</div>
                    <div v-if="s.country" class="text-[11px] text-slate-400">{{ s.country }}</div>
                  </div>
                </div>
              </td>
              <td><span class="bg-slate-100 border border-slate-200 rounded px-2 py-0.5 text-[11.5px] text-slate-600">{{ s.category ?? '—' }}</span></td>
              <td>
                <span class="px-2 py-0.5 rounded-full text-[11.5px] font-semibold"
                  :class="{
                    'bg-red-100 text-red-700': getRiskClass(s) === 'high',
                    'bg-amber-100 text-amber-700': getRiskClass(s) === 'medium',
                    'bg-emerald-100 text-emerald-700': getRiskClass(s) === 'low',
                  }">
                  {{ getRiskLabel(s) }}
                </span>
              </td>
              <td>
                <div class="text-[13px] font-semibold mb-1">{{ s.quality_score ?? '—' }}%</div>
                <div class="h-1.5 bg-slate-100 rounded-full w-[80px]">
                  <div class="h-full rounded-full transition-all"
                    :class="(s.quality_score ?? 0) >= 90 ? 'bg-emerald-500' : (s.quality_score ?? 0) >= 75 ? 'bg-amber-400' : 'bg-red-400'"
                    :style="{ width: (s.quality_score ?? 0) + '%' }"></div>
                </div>
              </td>
              <td><span :class="(s.rejection_rate ?? 0) > 5 ? 'text-red-500 font-semibold' : 'text-emerald-600 font-semibold'">{{ s.rejection_rate ?? 0 }}%</span></td>
              <td>
                <span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                  :class="{
                    'bg-emerald-100 text-emerald-700': s.status === 'approved',
                    'bg-amber-100 text-amber-700': s.status === 'conditional',
                    'bg-red-100 text-red-700': s.status === 'suspended',
                    'bg-blue-100 text-blue-700': s.status === 'pending',
                    'bg-slate-100 text-slate-500': !s.status,
                  }">
                  {{ s.status ?? 'Unknown' }}
                </span>
              </td>
              <td>
                <span v-if="isCertExpiringSoon(s)" class="text-red-600 font-semibold text-[12px]">⚠ {{ s.cert_expiry_date }}</span>
                <span v-else class="text-[12px] text-slate-500">{{ s.cert_expiry_date ?? '—' }}</span>
              </td>
              <td>
                <span v-if="isAuditDue(s)" class="text-amber-600 font-semibold text-[12px]">⚠ {{ s.next_audit_date }}</span>
                <span v-else class="text-[12px] text-slate-500">{{ s.next_audit_date ?? '—' }}</span>
              </td>
              <td>
                <span v-if="(s.open_capas ?? 0) > 0" class="px-2 py-0.5 rounded-full text-[11.5px] bg-red-100 text-red-700 font-semibold">{{ s.open_capas }}</span>
                <span v-else class="text-slate-400 text-[12px]">0</span>
              </td>
              <td>
                <div class="flex items-center gap-2">
                  <button class="text-blue-600 text-[12.5px] hover:underline font-medium" @click="openProfile(s)">Profile</button>
                  <button class="text-slate-400 text-[12.5px] hover:underline" @click="openEdit(s)">Edit</button>
                </div>
              </td>
            </tr>
            <tr v-if="filteredSuppliers.length === 0">
              <td colspan="10" class="text-center text-slate-400 py-8">No suppliers found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ═══ TAB: ONBOARDING ═══ -->
    <div v-else-if="activeTab === 'onboarding'" class="space-y-4">
      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="card-title mb-0">Supplier Onboarding Workflow</h3>
          <button class="btn-primary text-[12.5px] py-1.5 px-3" @click="openCreate">+ New Onboarding</button>
        </div>
        <div class="grid grid-cols-4 gap-3 mb-6">
          <div v-for="stage in onboardingStages" :key="stage.value"
            class="border rounded-xl p-3 text-center"
            :class="stage.color">
            <div class="text-[22px] font-bold">{{ onboardingByStage(stage.value).length }}</div>
            <div class="text-[12px] font-medium mt-0.5">{{ stage.label }}</div>
          </div>
        </div>
        <div class="space-y-3">
          <div v-for="s in pendingOnboarding" :key="s.id"
            class="flex items-center justify-between p-4 border border-slate-200 rounded-xl hover:border-blue-200 transition-colors">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center"
                :class="{
                  'bg-blue-100': s.status === 'pending',
                  'bg-amber-100': s.status === 'under_review',
                  'bg-emerald-100': s.status === 'approved',
                  'bg-red-100': s.status === 'suspended',
                }">
                <svg class="w-5 h-5" :class="{
                  'text-blue-600': s.status === 'pending',
                  'text-amber-600': s.status === 'under_review',
                  'text-emerald-600': s.status === 'approved',
                  'text-red-600': s.status === 'suspended',
                }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
              </div>
              <div>
                <div class="text-[14px] font-semibold">{{ s.name }}</div>
                <div class="text-[12px] text-slate-400">{{ s.category }} · Assigned to: {{ s.assigned_auditor ?? 'Unassigned' }}</div>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <div class="text-right text-[12px] text-slate-500">
                <div>Submitted: {{ s.onboarding_date ?? '—' }}</div>
                <div v-if="s.audit_findings_count">{{ s.audit_findings_count }} findings</div>
              </div>
              <span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                :class="{
                  'bg-blue-100 text-blue-700': s.status === 'pending',
                  'bg-amber-100 text-amber-700': s.status === 'under_review',
                  'bg-emerald-100 text-emerald-700': s.status === 'approved',
                  'bg-red-100 text-red-700': s.status === 'suspended',
                }">
                {{ s.status?.replace('_', ' ') ?? 'pending' }}
              </span>
              <button class="btn-outline text-[12px] py-1 px-3" @click="openProfile(s)">Review →</button>
            </div>
          </div>
          <div v-if="!pendingOnboarding.length" class="py-8 text-center text-slate-400 text-[13px]">No pending onboarding</div>
        </div>
      </div>
    </div>

    <!-- ═══ TAB: DOCUMENTS ═══ -->
    <div v-else-if="activeTab === 'documents'" class="space-y-4">
      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="card-title mb-0">Compliance Documents & Certifications</h3>
          <button class="btn-primary text-[12.5px] py-1.5 px-3" @click="openDocUpload">+ Upload Document</button>
        </div>
        <!-- Cert type summary -->
        <div class="grid grid-cols-4 gap-3 mb-5">
          <div v-for="ct in certTypes" :key="ct" class="border border-slate-200 rounded-xl p-3 text-center">
            <div class="text-[18px] font-bold text-slate-700">{{ docsByType(ct).length }}</div>
            <div class="text-[12px] text-slate-500 mt-0.5">{{ ct }}</div>
            <div v-if="expiringByType(ct).length" class="text-[11px] text-red-500 mt-0.5">{{ expiringByType(ct).length }} expiring</div>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="qms-table">
            <thead><tr><th>Document</th><th>Supplier</th><th>Type</th><th>Issue Date</th><th>Expiry</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="doc in supplierDocs" :key="doc.id">
                <td>
                  <div class="font-medium text-[13px]">{{ doc.name }}</div>
                  <div class="text-[11px] text-slate-400">{{ doc.file_name }}</div>
                </td>
                <td class="text-[12.5px]">{{ doc.supplier_name ?? '—' }}</td>
                <td><span class="bg-blue-50 text-blue-700 text-[11.5px] px-2 py-0.5 rounded font-medium">{{ doc.doc_type }}</span></td>
                <td class="text-[12.5px] text-slate-500">{{ doc.issue_date ?? '—' }}</td>
                <td>
                  <span v-if="isDocExpiringSoon(doc)" class="text-red-600 font-semibold text-[12px]">⚠ {{ doc.expiry_date }}</span>
                  <span v-else class="text-[12px] text-slate-500">{{ doc.expiry_date ?? 'No expiry' }}</span>
                </td>
                <td>
                  <span class="px-2 py-0.5 rounded-full text-[11.5px] font-semibold"
                    :class="doc.expiry_date && new Date(doc.expiry_date) < new Date() ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'">
                    {{ doc.expiry_date && new Date(doc.expiry_date) < new Date() ? 'Expired' : 'Valid' }}
                  </span>
                </td>
                <td>
                  <div class="flex gap-2">
                    <button class="text-blue-600 text-[12.5px] hover:underline" @click="downloadDoc(doc)">Download</button>
                    <button class="text-red-400 text-[12.5px] hover:underline" @click="deleteDoc(doc)">Delete</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!supplierDocs.length">
                <td colspan="7" class="text-center text-slate-400 py-8">No documents uploaded yet.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ═══ TAB: RISK ═══ -->
    <div v-else-if="activeTab === 'risk'" class="space-y-4">
      <div class="card">
        <h3 class="card-title">Supplier Risk Dashboard</h3>
        <p class="text-[13px] text-slate-500 mb-4">Risk score computed from quality score (40%), rejection rate (30%), late deliveries (20%), and open CAPAs (10%).</p>
        <div class="overflow-x-auto">
          <table class="qms-table">
            <thead><tr><th>Supplier</th><th>Quality (40%)</th><th>Rejection (30%)</th><th>Late Del. (20%)</th><th>Open CAPAs (10%)</th><th>Risk Score</th><th>Level</th></tr></thead>
            <tbody>
              <tr v-for="s in suppliersSortedByRisk" :key="s.id">
                <td>
                  <div class="font-semibold text-[13px]">{{ s.name }}</div>
                  <div class="text-[11px] text-slate-400">{{ s.category }}</div>
                </td>
                <td>
                  <span :class="(s.quality_score ?? 0) < 75 ? 'text-red-600 font-semibold' : 'text-slate-700'">{{ s.quality_score ?? '—' }}%</span>
                </td>
                <td>
                  <span :class="(s.rejection_rate ?? 0) > 5 ? 'text-red-600 font-semibold' : 'text-slate-700'">{{ s.rejection_rate ?? 0 }}%</span>
                </td>
                <td class="text-[12.5px]">{{ s.late_deliveries ?? 0 }}</td>
                <td class="text-[12.5px]">{{ s.open_capas ?? 0 }}</td>
                <td>
                  <div class="flex items-center gap-2">
                    <div class="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div class="h-full rounded-full"
                        :class="computeRiskScore(s) >= 70 ? 'bg-red-500' : computeRiskScore(s) >= 40 ? 'bg-amber-400' : 'bg-emerald-500'"
                        :style="`width:${computeRiskScore(s)}%`"></div>
                    </div>
                    <span class="text-[13px] font-semibold">{{ computeRiskScore(s) }}</span>
                  </div>
                </td>
                <td>
                  <span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                    :class="{
                      'bg-red-100 text-red-700': getRiskClass(s) === 'high',
                      'bg-amber-100 text-amber-700': getRiskClass(s) === 'medium',
                      'bg-emerald-100 text-emerald-700': getRiskClass(s) === 'low',
                    }">
                    {{ getRiskLabel(s) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ═══ TAB: CAPAs ═══ -->
    <div v-else-if="activeTab === 'capas'" class="card">
      <div class="flex items-center justify-between mb-4">
        <h3 class="card-title mb-0">Supplier CAPAs & Non-Conformances</h3>
        <button class="btn-primary text-[12.5px] py-1.5 px-3" @click="openCreateCapa">+ Create CAPA</button>
      </div>
      <div class="overflow-x-auto">
        <table class="qms-table">
          <thead><tr><th>CAPA ID</th><th>Supplier</th><th>Linked To</th><th>Category</th><th>Severity</th><th>Status</th><th>Due Date</th><th>Actions</th></tr></thead>
          <tbody>
            <tr v-for="capa in supplierCapas" :key="capa.id">
              <td class="font-mono text-[12.5px] font-semibold">{{ capa.id }}</td>
              <td class="text-[12.5px]">{{ capa.supplier_name ?? '—' }}</td>
              <td class="text-[12px] text-slate-500">{{ capa.linked_type ?? '—' }}: {{ capa.linked_id ?? '—' }}</td>
              <td class="text-[12.5px]">{{ capa.category }}</td>
              <td>
                <span class="px-2 py-0.5 rounded-full text-[11.5px] font-semibold"
                  :class="{
                    'bg-red-100 text-red-700': capa.severity === 'critical',
                    'bg-amber-100 text-amber-700': capa.severity === 'major',
                    'bg-blue-100 text-blue-700': capa.severity === 'minor',
                  }">{{ capa.severity }}</span>
              </td>
              <td>
                <span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                  :class="{
                    'bg-red-100 text-red-700': capa.status === 'open',
                    'bg-amber-100 text-amber-700': capa.status === 'in_progress',
                    'bg-emerald-100 text-emerald-700': capa.status === 'closed',
                  }">{{ capa.status?.replace('_', ' ') }}</span>
              </td>
              <td>
                <span v-if="isOverdue(capa)" class="text-red-600 font-semibold text-[12px]">⚠ {{ capa.due_date }}</span>
                <span v-else class="text-[12px] text-slate-500">{{ capa.due_date ?? '—' }}</span>
              </td>
              <td>
                <button class="text-blue-600 text-[12.5px] hover:underline" @click="openCapaDetail(capa)">View</button>
              </td>
            </tr>
            <tr v-if="!supplierCapas.length">
              <td colspan="8" class="text-center text-slate-400 py-8">No supplier CAPAs found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ═══ TAB: DELIVERIES ═══ -->
    <div v-else-if="activeTab === 'deliveries'" class="card">
      <div class="flex items-center justify-between mb-4">
        <h3 class="card-title mb-0">Recent Deliveries</h3>
        <button class="btn-primary text-[12.5px] py-1.5 px-3" @click="openCreateDelivery">+ Log Delivery</button>
      </div>
      <div v-if="loading" class="py-10 text-center text-slate-400">Loading...</div>
      <div v-else class="overflow-x-auto">
        <table class="qms-table">
          <thead><tr><th>Delivery ID</th><th>Supplier</th><th>Material</th><th>Qty</th><th>Received</th><th>On Time</th><th>QC Result</th><th>Status</th></tr></thead>
          <tbody>
            <tr v-for="d in deliveries" :key="d.id">
              <td class="font-mono text-[12.5px]">{{ d.id }}</td>
              <td class="text-[12.5px]">{{ d.supplier?.name ?? '—' }}</td>
              <td class="text-[12.5px]">{{ d.material }}</td>
              <td class="text-[12.5px]">{{ d.quantity }}</td>
              <td class="text-[12.5px] text-slate-500">{{ d.received_date }}</td>
              <td>
                <span v-if="d.on_time === true" class="text-emerald-600 text-[12px] font-semibold">✓ On Time</span>
                <span v-else-if="d.on_time === false" class="text-red-600 text-[12px] font-semibold">✗ Late</span>
                <span v-else class="text-slate-400 text-[12px]">—</span>
              </td>
              <td>
                <span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                  :class="{
                    'bg-emerald-100 text-emerald-700': d.qc_result === 'pass',
                    'bg-red-100 text-red-700': d.qc_result === 'fail',
                    'bg-slate-100 text-slate-500': !d.qc_result,
                  }">{{ d.qc_result ?? 'Pending' }}</span>
              </td>
              <td>
                <span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-slate-100 text-slate-600">{{ d.status }}</span>
              </td>
            </tr>
            <tr v-if="!deliveries.length">
              <td colspan="8" class="text-center text-slate-400 py-8">No deliveries found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ══════════════════════════════════════
         MODAL: ALERTS PANEL
    ══════════════════════════════════════ -->
    <QmsModal v-model="showAlerts" title="Active Alerts" :max-width="560">
      <div class="space-y-3">
        <div v-if="!allAlerts.length" class="py-8 text-center text-slate-400">No active alerts — all clear!</div>
        <div v-for="alert in allAlerts" :key="alert.id"
          class="flex items-start gap-3 p-3 rounded-xl border"
          :class="{
            'border-red-200 bg-red-50': alert.severity === 'critical',
            'border-amber-200 bg-amber-50': alert.severity === 'warning',
            'border-blue-200 bg-blue-50': alert.severity === 'info',
          }">
          <svg class="w-4 h-4 mt-0.5 shrink-0"
            :class="{
              'text-red-500': alert.severity === 'critical',
              'text-amber-500': alert.severity === 'warning',
              'text-blue-500': alert.severity === 'info',
            }"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          <div>
            <div class="text-[13px] font-semibold"
              :class="{
                'text-red-800': alert.severity === 'critical',
                'text-amber-800': alert.severity === 'warning',
                'text-blue-800': alert.severity === 'info',
              }">{{ alert.title }}</div>
            <div class="text-[12px] mt-0.5"
              :class="{
                'text-red-600': alert.severity === 'critical',
                'text-amber-600': alert.severity === 'warning',
                'text-blue-600': alert.severity === 'info',
              }">{{ alert.message }}</div>
          </div>
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showAlerts = false">Close</button>
      </template>
    </QmsModal>

    <!-- ══════════════════════════════════════
         MODAL: SUPPLIER PROFILE
    ══════════════════════════════════════ -->
    <QmsModal v-if="profileSupplier" v-model="showProfile" :title="`Supplier Profile — ${profileSupplier.name}`" :max-width="700">
      <div class="space-y-5">
        <!-- Status bar -->
        <div class="flex items-center gap-3 p-3 rounded-xl border"
          :class="{
            'border-emerald-200 bg-emerald-50': profileSupplier.status === 'approved',
            'border-amber-200 bg-amber-50': profileSupplier.status === 'conditional' || profileSupplier.status === 'under_review',
            'border-red-200 bg-red-50': profileSupplier.status === 'suspended',
            'border-blue-200 bg-blue-50': profileSupplier.status === 'pending',
          }">
          <div class="flex-1 grid grid-cols-4 gap-4 text-center">
            <div>
              <div class="text-[11px] text-slate-500 uppercase tracking-wide">Status</div>
              <div class="text-[13px] font-semibold capitalize mt-0.5">{{ profileSupplier.status?.replace('_', ' ') ?? '—' }}</div>
            </div>
            <div>
              <div class="text-[11px] text-slate-500 uppercase tracking-wide">Approval Date</div>
              <div class="text-[13px] font-semibold mt-0.5">{{ profileSupplier.approval_date ?? '—' }}</div>
            </div>
            <div>
              <div class="text-[11px] text-slate-500 uppercase tracking-wide">Review Date</div>
              <div class="text-[13px] font-semibold mt-0.5">{{ profileSupplier.review_date ?? '—' }}</div>
            </div>
            <div>
              <div class="text-[11px] text-slate-500 uppercase tracking-wide">Risk Level</div>
              <div class="text-[13px] font-semibold mt-0.5"
                :class="{
                  'text-red-600': getRiskClass(profileSupplier) === 'high',
                  'text-amber-600': getRiskClass(profileSupplier) === 'medium',
                  'text-emerald-600': getRiskClass(profileSupplier) === 'low',
                }">{{ getRiskLabel(profileSupplier) }}</div>
            </div>
          </div>
        </div>

        <!-- Contact info -->
        <div class="grid grid-cols-2 gap-4">
          <div>
            <div class="text-[11px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Supplier Details</div>
            <div class="space-y-1.5 text-[12.5px]">
              <div><span class="text-slate-500 w-28 inline-block">ID:</span><span class="font-mono font-semibold">{{ profileSupplier.id }}</span></div>
              <div><span class="text-slate-500 w-28 inline-block">Category:</span>{{ profileSupplier.category ?? '—' }}</div>
              <div><span class="text-slate-500 w-28 inline-block">Country:</span>{{ profileSupplier.country ?? '—' }}</div>
              <div><span class="text-slate-500 w-28 inline-block">Payment Terms:</span>{{ profileSupplier.payment_terms ?? '—' }}</div>
              <div><span class="text-slate-500 w-28 inline-block">Material Codes:</span>{{ profileSupplier.material_codes ?? '—' }}</div>
            </div>
          </div>
          <div>
            <div class="text-[11px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Contacts</div>
            <div class="space-y-1.5 text-[12.5px]">
              <div><span class="text-slate-500 w-28 inline-block">Primary:</span>{{ profileSupplier.contact_name ?? '—' }}</div>
              <div><span class="text-slate-500 w-28 inline-block">Email:</span>{{ profileSupplier.contact_email ?? '—' }}</div>
              <div><span class="text-slate-500 w-28 inline-block">Phone:</span>{{ profileSupplier.contact_phone ?? '—' }}</div>
              <div><span class="text-slate-500 w-28 inline-block">Alt Contact:</span>{{ profileSupplier.alt_contact_name ?? '—' }}</div>
            </div>
          </div>
        </div>

        <!-- Performance metrics -->
        <div>
          <div class="text-[11px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Performance</div>
          <div class="grid grid-cols-4 gap-3">
            <div class="bg-slate-50 rounded-xl p-3 text-center">
              <div class="text-[20px] font-bold text-emerald-600">{{ profileSupplier.quality_score ?? '—' }}%</div>
              <div class="text-[11px] text-slate-500 mt-0.5">Quality Score</div>
            </div>
            <div class="bg-slate-50 rounded-xl p-3 text-center">
              <div class="text-[20px] font-bold" :class="(profileSupplier.rejection_rate ?? 0) > 5 ? 'text-red-500' : 'text-emerald-600'">{{ profileSupplier.rejection_rate ?? 0 }}%</div>
              <div class="text-[11px] text-slate-500 mt-0.5">Rejection Rate</div>
            </div>
            <div class="bg-slate-50 rounded-xl p-3 text-center">
              <div class="text-[20px] font-bold text-slate-700">{{ profileSupplier.late_deliveries ?? 0 }}</div>
              <div class="text-[11px] text-slate-500 mt-0.5">Late Deliveries</div>
            </div>
            <div class="bg-slate-50 rounded-xl p-3 text-center">
              <div class="text-[20px] font-bold" :class="(profileSupplier.open_capas ?? 0) > 0 ? 'text-red-500' : 'text-slate-700'">{{ profileSupplier.open_capas ?? 0 }}</div>
              <div class="text-[11px] text-slate-500 mt-0.5">Open CAPAs</div>
            </div>
          </div>
        </div>

        <!-- Certifications -->
        <div>
          <div class="text-[11px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Certifications</div>
          <div class="flex flex-wrap gap-2">
            <span v-for="cert in (profileSupplier.certifications ?? []).filter(Boolean)" :key="cert"
              class="px-3 py-1 rounded-full text-[12px] font-semibold bg-blue-100 text-blue-700">{{ cert }}</span>
            <span v-if="!(profileSupplier.certifications ?? []).filter(Boolean).length" class="text-[12.5px] text-slate-400">No certifications listed</span>
          </div>
          <div v-if="profileSupplier.cert_expiry_date" class="mt-2 text-[12px]"
            :class="isCertExpiringSoon(profileSupplier) ? 'text-red-600 font-semibold' : 'text-slate-500'">
            Cert Expiry: {{ profileSupplier.cert_expiry_date }}
            <span v-if="isCertExpiringSoon(profileSupplier)"> ⚠ Expiring within 90 days</span>
          </div>
        </div>

        <!-- Audit info -->
        <div class="grid grid-cols-2 gap-4">
          <div>
            <div class="text-[11px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Audit Information</div>
            <div class="space-y-1.5 text-[12.5px]">
              <div><span class="text-slate-500 w-32 inline-block">Last Audit:</span>{{ profileSupplier.last_audit_date ?? '—' }}</div>
              <div><span class="text-slate-500 w-32 inline-block">Next Audit:</span>
                <span :class="isAuditDue(profileSupplier) ? 'text-amber-600 font-semibold' : ''">
                  {{ profileSupplier.next_audit_date ?? '—' }}
                </span>
              </div>
              <div><span class="text-slate-500 w-32 inline-block">Assigned To:</span>{{ profileSupplier.assigned_auditor ?? '—' }}</div>
            </div>
          </div>
          <div>
            <div class="text-[11px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Onboarding</div>
            <div class="space-y-1.5 text-[12.5px]">
              <div><span class="text-slate-500 w-32 inline-block">Onboarding Date:</span>{{ profileSupplier.onboarding_date ?? '—' }}</div>
              <div><span class="text-slate-500 w-32 inline-block">Findings:</span>{{ profileSupplier.audit_findings_count ?? 0 }}</div>
            </div>
          </div>
        </div>

        <!-- Notes -->
        <div>
          <div class="text-[11px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Audit Comments / Notes</div>
          <div class="bg-slate-50 rounded-xl p-3 text-[12.5px] text-slate-600 min-h-[60px]">
            {{ profileSupplier.notes ?? 'No notes recorded.' }}
          </div>
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showProfile = false">Close</button>
        <button class="btn-primary" @click="() => { showProfile = false; openEdit(profileSupplier) }">Edit Supplier</button>
      </template>
    </QmsModal>

    <!-- ══════════════════════════════════════
         MODAL: CREATE SUPPLIER
    ══════════════════════════════════════ -->
    <QmsModal v-model="showCreate" title="Add Supplier" :max-width="620">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Supplier ID *</label>
            <input v-model="form.id" class="qms-input" placeholder="e.g. SUP-005" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Name *</label>
            <input v-model="form.name" class="qms-input" placeholder="e.g. Green Valley Farms" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Category</label>
            <input v-model="form.category" class="qms-input" placeholder="e.g. Raw Milk" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Country</label>
            <input v-model="form.country" class="qms-input" placeholder="e.g. USA" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Status</label>
            <select v-model="form.status" class="qms-input">
              <option value="pending">Pending</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="conditional">Conditional</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Assigned Auditor</label>
            <input v-model="form.assigned_auditor" class="qms-input" placeholder="e.g. Jane Smith" />
          </div>
        </div>
        <div class="grid grid-cols-3 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Quality Score (%)</label>
            <input v-model="form.quality_score" type="number" min="0" max="100" class="qms-input" placeholder="95" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Rejection Rate (%)</label>
            <input v-model="form.rejection_rate" type="number" min="0" max="100" step="0.1" class="qms-input" placeholder="2.0" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Payment Terms</label>
            <input v-model="form.payment_terms" class="qms-input" placeholder="e.g. Net 30" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Contact Name</label>
            <input v-model="form.contact_name" class="qms-input" placeholder="Primary contact" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Contact Email</label>
            <input v-model="form.contact_email" class="qms-input" type="email" placeholder="contact@supplier.com" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Approval Date</label>
            <input v-model="form.approval_date" type="date" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Review Date</label>
            <input v-model="form.review_date" type="date" class="qms-input" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Cert Expiry Date</label>
            <input v-model="form.cert_expiry_date" type="date" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Next Audit Date</label>
            <input v-model="form.next_audit_date" type="date" class="qms-input" />
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Certifications (comma-separated)</label>
          <input v-model="form.certifications_raw" class="qms-input" placeholder="e.g. ISO 9001, HACCP, GMP" />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Material Codes</label>
          <input v-model="form.material_codes" class="qms-input" placeholder="e.g. RM-001, RM-002" />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Notes</label>
          <textarea v-model="form.notes" class="qms-input resize-none" rows="2" placeholder="Audit comments, conditions, etc." />
        </div>
        <div v-if="createError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ createError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreate = false">Cancel</button>
        <button class="btn-primary" :disabled="creating" @click="handleCreate">
          {{ creating ? 'Adding...' : 'Add Supplier' }}
        </button>
      </template>
    </QmsModal>

    <!-- ══════════════════════════════════════
         MODAL: EDIT SUPPLIER
    ══════════════════════════════════════ -->
    <QmsModal v-if="selected" v-model="showEdit" :title="`Edit: ${selected.name}`" :max-width="620">
      <div class="space-y-4">
        <div class="grid grid-cols-3 gap-3">
          <div class="bg-slate-50 rounded-lg px-3 py-2.5">
            <p class="text-[11px] text-slate-400 uppercase tracking-wide mb-1">Supplier ID</p>
            <p class="text-[13px] font-mono font-semibold text-slate-700">{{ selected.id }}</p>
          </div>
          <div class="bg-slate-50 rounded-lg px-3 py-2.5">
            <p class="text-[11px] text-slate-400 uppercase tracking-wide mb-1">Category</p>
            <p class="text-[13px] font-medium text-slate-700">{{ selected.category }}</p>
          </div>
          <div class="bg-slate-50 rounded-lg px-3 py-2.5">
            <p class="text-[11px] text-slate-400 uppercase tracking-wide mb-1">Risk Level</p>
            <p class="text-[13px] font-medium"
              :class="{
                'text-red-600': getRiskClass(selected) === 'high',
                'text-amber-600': getRiskClass(selected) === 'medium',
                'text-emerald-600': getRiskClass(selected) === 'low',
              }">{{ getRiskLabel(selected) }}</p>
          </div>
        </div>
        <hr class="border-slate-100" />
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Supplier Name</label>
            <input v-model="editForm.name" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Country</label>
            <input v-model="editForm.country" class="qms-input" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Status</label>
            <select v-model="editForm.status" class="qms-input">
              <option value="pending">Pending</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="conditional">Conditional</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Assigned Auditor</label>
            <input v-model="editForm.assigned_auditor" class="qms-input" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Quality Score (%)</label>
            <input v-model="editForm.quality_score" type="number" min="0" max="100" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Rejection Rate (%)</label>
            <input v-model="editForm.rejection_rate" type="number" min="0" max="100" step="0.1" class="qms-input" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Contact Name</label>
            <input v-model="editForm.contact_name" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Contact Email</label>
            <input v-model="editForm.contact_email" class="qms-input" type="email" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Alt Contact Name</label>
            <input v-model="editForm.alt_contact_name" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Phone</label>
            <input v-model="editForm.contact_phone" class="qms-input" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Payment Terms</label>
            <input v-model="editForm.payment_terms" class="qms-input" placeholder="e.g. Net 30" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Material Codes</label>
            <input v-model="editForm.material_codes" class="qms-input" placeholder="e.g. RM-001" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Approval Date</label>
            <input v-model="editForm.approval_date" type="date" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Review Date</label>
            <input v-model="editForm.review_date" type="date" class="qms-input" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Cert Expiry Date</label>
            <input v-model="editForm.cert_expiry_date" type="date" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Next Audit Date</label>
            <input v-model="editForm.next_audit_date" type="date" class="qms-input" />
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Certifications (comma-separated)</label>
          <input v-model="editForm.certifications_raw" class="qms-input" placeholder="ISO 9001, HACCP, GMP, FDA" />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Notes</label>
          <textarea v-model="editForm.notes" class="qms-input resize-none" rows="3" placeholder="Audit comments, conditions, etc." />
        </div>
        <div v-if="editError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ editError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showEdit = false">Cancel</button>
        <button class="btn-primary" :disabled="saving" @click="handleSave">
          {{ saving ? 'Saving...' : 'Save Changes' }}
        </button>
      </template>
    </QmsModal>

    <!-- ══════════════════════════════════════
         MODAL: DOCUMENT UPLOAD
    ══════════════════════════════════════ -->
    <QmsModal v-model="showDocUpload" title="Upload Compliance Document" :max-width="500">
      <div class="space-y-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Supplier *</label>
          <select v-model="docForm.supplier_id" class="qms-input">
            <option value="">— Select Supplier —</option>
            <option v-for="s in suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Document Name *</label>
            <input v-model="docForm.name" class="qms-input" placeholder="e.g. ISO 9001 Certificate" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Document Type *</label>
            <select v-model="docForm.doc_type" class="qms-input">
              <option v-for="ct in certTypes" :key="ct" :value="ct">{{ ct }}</option>
              <option value="Contract">Contract</option>
              <option value="Audit Report">Audit Report</option>
              <option value="SOP">SOP</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Issue Date</label>
            <input v-model="docForm.issue_date" type="date" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Expiry Date</label>
            <input v-model="docForm.expiry_date" type="date" class="qms-input" />
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">File *</label>
          <div class="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-blue-300 transition-colors cursor-pointer"
            @click="($refs.fileInput as HTMLInputElement)?.click()">
            <svg class="w-8 h-8 mx-auto text-slate-400 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <p class="text-[13px] text-slate-500">{{ docForm.file ? docForm.file.name : 'Click to upload or drag & drop' }}</p>
            <p class="text-[11.5px] text-slate-400 mt-1">PDF, DOC, DOCX up to 10MB</p>
          </div>
          <input ref="fileInput" type="file" accept=".pdf,.doc,.docx,.png,.jpg" class="hidden" @change="(e) => { docForm.file = (e.target as HTMLInputElement).files?.[0] ?? null }" />
        </div>
        <div v-if="docUploadError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ docUploadError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showDocUpload = false">Cancel</button>
        <button class="btn-primary" :disabled="uploadingDoc" @click="handleDocUpload">
          {{ uploadingDoc ? 'Uploading...' : 'Upload Document' }}
        </button>
      </template>
    </QmsModal>

    <!-- ══════════════════════════════════════
         MODAL: CREATE CAPA
    ══════════════════════════════════════ -->
    <QmsModal v-model="showCreateCapa" title="Create Supplier CAPA" :max-width="520">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">CAPA ID (auto-generated)</label>
            <input v-model="capaForm.id" class="qms-input bg-slate-50 text-slate-500" readonly />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Supplier *</label>
            <select v-model="capaForm.supplier_id" class="qms-input">
              <option value="">— Select Supplier —</option>
              <option v-for="s in suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Linked To</label>
            <select v-model="capaForm.linked_type" class="qms-input">
              <option value="">None</option>
              <option value="Delivery">Delivery</option>
              <option value="Audit Finding">Audit Finding</option>
              <option value="Inspection">Inspection</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">
              Linked ID
              <span class="text-slate-400 font-normal ml-1 text-[11px]">
                {{ capaForm.linked_type === 'Delivery' ? '(Delivery ID e.g. DEL-001)' : capaForm.linked_type === 'Audit Finding' ? '(Audit ID)' : capaForm.linked_type === 'Inspection' ? '(Inspection ID e.g. INSP-2026-001)' : '(optional reference ID)' }}
              </span>
            </label>
            <input v-model="capaForm.linked_id" class="qms-input"
              :placeholder="capaForm.linked_type === 'Delivery' ? 'e.g. DEL-001' : capaForm.linked_type === 'Inspection' ? 'e.g. INSP-2026-001' : 'Reference ID'" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Category</label>
            <input v-model="capaForm.category" class="qms-input" placeholder="e.g. Supplier Non-Conformance" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Severity</label>
            <select v-model="capaForm.severity" class="qms-input">
              <option value="minor">Minor</option>
              <option value="major">Major</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Due Date</label>
          <input v-model="capaForm.due_date" type="date" class="qms-input" />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Description *</label>
          <textarea v-model="capaForm.description" class="qms-input resize-none" rows="3" placeholder="Describe the non-conformance or finding..." />
        </div>
        <div v-if="capaError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ capaError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreateCapa = false">Cancel</button>
        <button class="btn-primary" :disabled="creatingCapa" @click="handleCreateCapa">
          {{ creatingCapa ? 'Creating...' : 'Create CAPA' }}
        </button>
      </template>
    </QmsModal>

    <!-- ══════════════════════════════════════
         MODAL: CAPA DETAIL
    ══════════════════════════════════════ -->
    <QmsModal v-if="selectedCapa" v-model="showCapaDetail" :title="`CAPA: ${selectedCapa.id}`" :max-width="520">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-slate-50 rounded-lg px-3 py-2.5">
            <p class="text-[11px] text-slate-400 uppercase tracking-wide mb-1">Supplier</p>
            <p class="text-[13px] font-semibold">{{ selectedCapa.supplier_name ?? '—' }}</p>
          </div>
          <div class="bg-slate-50 rounded-lg px-3 py-2.5">
            <p class="text-[11px] text-slate-400 uppercase tracking-wide mb-1">Severity</p>
            <p class="text-[13px] font-semibold capitalize">{{ selectedCapa.severity }}</p>
          </div>
        </div>
        <div>
          <p class="text-[11px] text-slate-400 uppercase tracking-wide mb-1.5">Description</p>
          <p class="text-[13px] text-slate-700">{{ selectedCapa.description }}</p>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Status</label>
            <select v-model="selectedCapa.status" class="qms-input" @change="updateCapaStatus">
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Due Date</label>
            <p class="text-[13px] mt-2" :class="isOverdue(selectedCapa) ? 'text-red-600 font-semibold' : 'text-slate-700'">{{ selectedCapa.due_date ?? '—' }}</p>
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Resolution Notes</label>
          <textarea v-model="selectedCapa.resolution_notes" class="qms-input resize-none" rows="3" placeholder="Describe corrective actions taken..." />
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCapaDetail = false">Close</button>
        <button class="btn-primary" @click="saveCapaDetail">Save</button>
      </template>
    </QmsModal>

  <!-- MODAL: LOG DELIVERY -->
  <QmsModal v-model="showCreateDelivery" title="Log New Delivery" :max-width="560">
    <div class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Delivery ID (auto-generated)</label>
          <input v-model="deliveryForm.id" class="qms-input bg-slate-50 text-slate-500" readonly />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Supplier *</label>
          <select v-model="deliveryForm.supplier_id" class="qms-input">
            <option value="">— Select Supplier —</option>
            <option v-for="s in suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Material *</label>
          <input v-model="deliveryForm.material" class="qms-input" placeholder="e.g. Raw Milk, Packaging" />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Quantity</label>
          <input v-model="deliveryForm.quantity" class="qms-input" placeholder="e.g. 500 L" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Received Date *</label>
          <input v-model="deliveryForm.received_date" type="date" class="qms-input" />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">On Time?</label>
          <select v-model="deliveryForm.on_time" class="qms-input">
            <option :value="null">— Not set —</option>
            <option :value="true">Yes — On Time</option>
            <option :value="false">No — Late</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">QC Result</label>
          <select v-model="deliveryForm.qc_result" class="qms-input">
            <option value="">— Pending —</option>
            <option value="pass">Pass</option>
            <option value="fail">Fail</option>
          </select>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Status</label>
          <select v-model="deliveryForm.status" class="qms-input">
            <option value="received">Received</option>
            <option value="inspecting">Inspecting</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>
      <div>
        <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Notes</label>
        <textarea v-model="deliveryForm.notes" class="qms-input resize-none" rows="2" placeholder="Any delivery notes or conditions..." />
      </div>
      <div v-if="deliveryError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ deliveryError }}</div>
    </div>
    <template #footer>
      <button class="btn-outline" @click="showCreateDelivery = false">Cancel</button>
      <button class="btn-primary" :disabled="creatingDelivery" @click="handleCreateDelivery">
        {{ creatingDelivery ? 'Saving...' : 'Log Delivery' }}
      </button>
    </template>
  </QmsModal>

  </div>
</template>

<script setup lang="ts">
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)

useHead({ title: 'Suppliers – QMS Pro' })
const supabase = useSupabaseClient() as any
const { suppliers, deliveries, loading, fetchSuppliers, fetchDeliveries } = useSuppliers()

// ── Tabs ────────────────────────────────────────────────────────────────
const activeTab = ref('scorecards')

// ── Filters ─────────────────────────────────────────────────────────────
const search       = ref('')
const filterStatus = ref('')
const filterRisk   = ref('')

// ── Chart ────────────────────────────────────────────────────────────────
const supplierChart = ref<HTMLCanvasElement | null>(null)
let chartInst: any = null

// ── Supplier docs ─────────────────────────────────────────────────────────
const supplierDocs = ref<any[]>([])
const certTypes    = ['ISO 9001', 'GMP', 'HACCP', 'FDA', 'ISO 22000']

// ── Supplier CAPAs ────────────────────────────────────────────────────────
const supplierCapas  = ref<any[]>([])

// ── Modals ────────────────────────────────────────────────────────────────
const showAlerts     = ref(false)
const showProfile    = ref(false)
const profileSupplier = ref<any>(null)
const showCreate     = ref(false)
const showEdit       = ref(false)
const showDocUpload  = ref(false)
const showCreateCapa = ref(false)
const showCapaDetail = ref(false)
const selectedCapa   = ref<any>(null)

// ── Delivery form ─────────────────────────────────────────────────────────
const showCreateDelivery = ref(false)
const creatingDelivery   = ref(false)
const deliveryError      = ref('')
const deliveryForm = reactive({
  id: '', supplier_id: '', material: '', quantity: '',
  received_date: '', on_time: null as boolean | null,
  qc_result: '', status: 'received', notes: '',
})

// ── Create form ───────────────────────────────────────────────────────────
const creating    = ref(false)
const createError = ref('')
const form = reactive({
  id: '', name: '', category: '', country: '', status: 'pending',
  quality_score: '', rejection_rate: '', contact_name: '', contact_email: '',
  payment_terms: '', material_codes: '', approval_date: '', review_date: '',
  cert_expiry_date: '', next_audit_date: '', certifications_raw: '',
  assigned_auditor: '', notes: '',
})

// ── Edit form ─────────────────────────────────────────────────────────────
const selected  = ref<any>(null)
const saving    = ref(false)
const editError = ref('')
const editForm  = reactive({
  name: '', quality_score: 0, rejection_rate: 0, status: '',
  next_audit_date: '', contact_name: '', contact_email: '', contact_phone: '',
  alt_contact_name: '', country: '', payment_terms: '', material_codes: '',
  approval_date: '', review_date: '', cert_expiry_date: '',
  assigned_auditor: '', certifications_raw: '', notes: '',
})

// ── Doc upload form ───────────────────────────────────────────────────────
const uploadingDoc  = ref(false)
const docUploadError = ref('')
const docForm = reactive({
  supplier_id: '', name: '', doc_type: 'ISO 9001',
  issue_date: '', expiry_date: '', file: null as File | null,
})

// ── CAPA form ─────────────────────────────────────────────────────────────
const creatingCapa = ref(false)
const capaError    = ref('')
const capaForm = reactive({
  id: '', supplier_id: '', linked_type: '', linked_id: '',
  category: 'Supplier Non-Conformance', severity: 'major',
  due_date: '', description: '',
})

// ── Computed: Tabs with badges ────────────────────────────────────────────
const tabs = computed(() => [
  { label: 'ASL Scorecards',   value: 'scorecards' },
  { label: 'Onboarding',       value: 'onboarding',  badge: pendingOnboarding.value.length || null },
  { label: 'Documents',        value: 'documents',   badge: expiringDocs.value.length || null },
  { label: 'Risk',             value: 'risk' },
  { label: 'CAPAs',            value: 'capas',       badge: supplierCapas.value.filter((c: any) => c.status === 'open').length || null },
  { label: 'Deliveries',       value: 'deliveries' },
])

// ── Risk helpers ──────────────────────────────────────────────────────────
function computeRiskScore(s: any): number {
  const qualityRisk  = Math.max(0, 100 - (s.quality_score ?? 100)) * 0.40
  const rejectionRisk = Math.min((s.rejection_rate ?? 0) * 5, 100) * 0.30
  const lateRisk     = Math.min((s.late_deliveries ?? 0) * 10, 100) * 0.20
  const capaRisk     = Math.min((s.open_capas ?? 0) * 20, 100) * 0.10
  return Math.round(qualityRisk + rejectionRisk + lateRisk + capaRisk)
}

function getRiskClass(s: any): 'high' | 'medium' | 'low' {
  const score = computeRiskScore(s)
  if (score >= 70) return 'high'
  if (score >= 40) return 'medium'
  return 'low'
}

function getRiskLabel(s: any): string {
  const cls = getRiskClass(s)
  if (cls === 'high') return `High Risk (${computeRiskScore(s)})`
  if (cls === 'medium') return `Medium Risk (${computeRiskScore(s)})`
  return `Low Risk (${computeRiskScore(s)})`
}

// ── Date helpers ──────────────────────────────────────────────────────────
function isCertExpiringSoon(s: any): boolean {
  if (!s.cert_expiry_date) return false
  const d = new Date(s.cert_expiry_date)
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() + 90)
  return d <= cutoff && d >= new Date()
}

function isAuditDue(s: any): boolean {
  if (!s.next_audit_date) return false
  const d = new Date(s.next_audit_date)
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() + 90)
  return d <= cutoff && d >= new Date()
}

function isDocExpiringSoon(doc: any): boolean {
  if (!doc.expiry_date) return false
  const d = new Date(doc.expiry_date)
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() + 90)
  return d <= cutoff && d >= new Date()
}

function isOverdue(capa: any): boolean {
  if (!capa.due_date || capa.status === 'closed') return false
  return new Date(capa.due_date) < new Date()
}

// ── Computed: Filtered / sorted ───────────────────────────────────────────
const filteredSuppliers = computed(() => {
  let list = suppliers.value as any[]
  if (search.value) {
    const s = search.value.toLowerCase()
    list = list.filter((x: any) => x.name?.toLowerCase().includes(s) || x.id?.toLowerCase().includes(s))
  }
  if (filterStatus.value) list = list.filter((x: any) => x.status === filterStatus.value)
  if (filterRisk.value)   list = list.filter((x: any) => getRiskClass(x) === filterRisk.value)
  return list
})

const highRiskSuppliers = computed(() =>
  (suppliers.value as any[]).filter((s: any) => getRiskClass(s) === 'high')
)

const pendingOnboarding = computed(() =>
  (suppliers.value as any[]).filter((s: any) =>
    s.status === 'pending' || s.status === 'under_review'
  )
)

const suppliersSortedByRisk = computed(() =>
  [...(suppliers.value as any[])].sort((a, b) => computeRiskScore(b) - computeRiskScore(a))
)

const expiringDocs = computed(() => supplierDocs.value.filter(isDocExpiringSoon))

// ── Stats ─────────────────────────────────────────────────────────────────
const stats = computed(() => {
  const list = suppliers.value as any[]
  const active     = list.filter((s: any) => s.status === 'approved').length
  const conditional = list.filter((s: any) => s.status === 'conditional').length
  const avgQuality = list.length
    ? Math.round(list.reduce((a: number, s: any) => a + (s.quality_score ?? 0), 0) / list.length)
    : 0
  const rejectionRate = list.length
    ? +(list.reduce((a: number, s: any) => a + (s.rejection_rate ?? 0), 0) / list.length).toFixed(1)
    : 0
  const highRisk = highRiskSuppliers.value.length
  const expiringCerts = list.filter(isCertExpiringSoon).length
  const auditsDue = list.filter(isAuditDue).length
  const openCapas = supplierCapas.value.filter((c: any) => c.status === 'open').length
  return { active, conditional, avgQuality, rejectionRate, highRisk, expiringCerts, auditsDue, openCapas }
})

// ── Alerts ────────────────────────────────────────────────────────────────
const allAlerts = computed(() => {
  const alerts: any[] = []
  ;(suppliers.value as any[]).forEach((s: any) => {
    if (getRiskClass(s) === 'high') alerts.push({ id: `risk-${s.id}`, severity: 'critical', title: `High-Risk Supplier: ${s.name}`, message: `Risk score ${computeRiskScore(s)}/100. Review immediately.` })
    if (isCertExpiringSoon(s)) alerts.push({ id: `cert-${s.id}`, severity: 'warning', title: `Cert Expiring: ${s.name}`, message: `Certification expires ${s.cert_expiry_date}. Renewal required within 90 days.` })
    if (isAuditDue(s)) alerts.push({ id: `audit-${s.id}`, severity: 'warning', title: `Audit Due: ${s.name}`, message: `Next audit scheduled ${s.next_audit_date}.` })
    if ((s.open_capas ?? 0) > 0) alerts.push({ id: `capa-${s.id}`, severity: 'warning', title: `Open CAPAs: ${s.name}`, message: `${s.open_capas} CAPA(s) pending resolution.` })
  })
  supplierCapas.value.filter(isOverdue).forEach((c: any) => {
    alerts.push({ id: `overdue-${c.id}`, severity: 'critical', title: `Overdue CAPA: ${c.id}`, message: `Was due ${c.due_date}. Supplier: ${c.supplier_name}.` })
  })
  return alerts
})

const alertCount = computed(() => allAlerts.value.length)

// ── Onboarding stages ─────────────────────────────────────────────────────
const onboardingStages = [
  { value: 'pending',      label: 'Pending',      color: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'under_review', label: 'Under Review',  color: 'border-amber-200 bg-amber-50 text-amber-700' },
  { value: 'approved',     label: 'Approved',      color: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'conditional',  label: 'Conditional',   color: 'border-orange-200 bg-orange-50 text-orange-700' },
]
function onboardingByStage(stage: string) {
  return (suppliers.value as any[]).filter((s: any) => s.status === stage)
}

// ── Doc helpers ───────────────────────────────────────────────────────────
function docsByType(type: string) { return supplierDocs.value.filter((d: any) => d.doc_type === type) }
function expiringByType(type: string) { return docsByType(type).filter(isDocExpiringSoon) }

// ── Chart ─────────────────────────────────────────────────────────────────
function drawChart() {
  if (chartInst) chartInst.destroy()
  if (!supplierChart.value) return
  const top = [...(suppliers.value as any[])].slice(0, 8)
  chartInst = new Chart(supplierChart.value, {
    type: 'bar',
    data: {
      labels: top.map((s: any) => s.name),
      datasets: [
        { label: 'Quality Score', data: top.map((s: any) => s.quality_score ?? 0), backgroundColor: '#10b981', borderRadius: 4 },
        { label: 'Risk Score', data: top.map((s: any) => computeRiskScore(s)), backgroundColor: '#f87171', borderRadius: 4 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'top', labels: { font: { size: 11 } } } },
      scales: {
        y: { min: 0, max: 100, grid: { color: '#f1f5f9' }, ticks: { font: { size: 11 } } },
        x: { grid: { display: false }, ticks: { font: { size: 11 } } },
      },
    },
  })
}

// ── Data fetching ──────────────────────────────────────────────────────────
async function fetchDocs() {
  const { data } = await supabase
    .from('supplier_documents')
    .select('*, supplier:supplier_id(name)')
    .order('created_at', { ascending: false })
  supplierDocs.value = (data ?? []).map((d: any) => ({
    ...d, supplier_name: d.supplier?.name,
  }))
}

async function fetchCapas() {
  const { data } = await supabase
    .from('non_conformances')
    .select('*')
    .ilike('category', '%supplier%')
    .order('created_at', { ascending: false })
  supplierCapas.value = data ?? []
}

// ── Actions ────────────────────────────────────────────────────────────────
function openAlerts() { showAlerts.value = true }

function openProfile(s: any) {
  profileSupplier.value = s
  showProfile.value = true
}

function openCreate() {
  Object.assign(form, {
    id: '', name: '', category: '', country: '', status: 'pending',
    quality_score: '', rejection_rate: '', contact_name: '', contact_email: '',
    payment_terms: '', material_codes: '', approval_date: '', review_date: '',
    cert_expiry_date: '', next_audit_date: '', certifications_raw: '',
    assigned_auditor: '', notes: '',
  })
  createError.value = ''
  showCreate.value = true
}

function openEdit(s: any) {
  selected.value = s
  Object.assign(editForm, {
    name: s.name, quality_score: s.quality_score ?? 0, rejection_rate: s.rejection_rate ?? 0,
    status: s.status, next_audit_date: s.next_audit_date ?? '', contact_name: s.contact_name ?? '',
    contact_email: s.contact_email ?? '', contact_phone: s.contact_phone ?? '',
    alt_contact_name: s.alt_contact_name ?? '', country: s.country ?? '',
    payment_terms: s.payment_terms ?? '', material_codes: s.material_codes ?? '',
    approval_date: s.approval_date ?? '', review_date: s.review_date ?? '',
    cert_expiry_date: s.cert_expiry_date ?? '', assigned_auditor: s.assigned_auditor ?? '',
    certifications_raw: (s.certifications ?? []).join(', '),
    notes: s.notes ?? '',
  })
  editError.value = ''
  showEdit.value = true
}

function openDocUpload() {
  Object.assign(docForm, { supplier_id: '', name: '', doc_type: 'ISO 9001', issue_date: '', expiry_date: '', file: null })
  docUploadError.value = ''
  showDocUpload.value = true
}

function openCreateCapa() {
  const rand = String(Math.floor(Math.random() * 900) + 100)
  Object.assign(capaForm, {
    id: `CAPA-SUP-${new Date().getFullYear()}-${rand}`,
    supplier_id: '', linked_type: '', linked_id: '',
    category: 'Supplier Non-Conformance', severity: 'major', due_date: '', description: '',
  })
  capaError.value = ''
  showCreateCapa.value = true
}

function openCapaDetail(capa: any) {
  selectedCapa.value = { ...capa }
  showCapaDetail.value = true
}

async function handleCreate() {
  if (!form.id || !form.name) { createError.value = 'Supplier ID and Name are required.'; return }
  creating.value = true; createError.value = ''
  try {
    const payload: any = {
      id: form.id, name: form.name, category: form.category, country: form.country,
      status: form.status, quality_score: Number(form.quality_score) || 0,
      rejection_rate: Number(form.rejection_rate) || 0,
      contact_name: form.contact_name || null, contact_email: form.contact_email || null,
      payment_terms: form.payment_terms || null, material_codes: form.material_codes || null,
      approval_date: form.approval_date || null, review_date: form.review_date || null,
      cert_expiry_date: form.cert_expiry_date || null, next_audit_date: form.next_audit_date || null,
      assigned_auditor: form.assigned_auditor || null, notes: form.notes || null,
      certifications: form.certifications_raw ? form.certifications_raw.split(',').map((c: string) => c.trim()).filter(Boolean) : [],
    }
    const { error } = await supabase.from('suppliers').insert(payload)
    if (error) throw error
    await fetchSuppliers()
    drawChart()
    showCreate.value = false
  } catch (e: any) { createError.value = e.message } finally { creating.value = false }
}

async function handleSave() {
  saving.value = true; editError.value = ''
  try {
    const payload: any = {
      name: editForm.name, quality_score: Number(editForm.quality_score),
      rejection_rate: Number(editForm.rejection_rate), status: editForm.status,
      next_audit_date: editForm.next_audit_date || null,
      contact_name: editForm.contact_name || null, contact_email: editForm.contact_email || null,
      contact_phone: editForm.contact_phone || null, alt_contact_name: editForm.alt_contact_name || null,
      country: editForm.country || null, payment_terms: editForm.payment_terms || null,
      material_codes: editForm.material_codes || null, approval_date: editForm.approval_date || null,
      review_date: editForm.review_date || null, cert_expiry_date: editForm.cert_expiry_date || null,
      assigned_auditor: editForm.assigned_auditor || null, notes: editForm.notes || null,
      certifications: editForm.certifications_raw ? editForm.certifications_raw.split(',').map((c: string) => c.trim()).filter(Boolean) : [],
    }
    const { error } = await supabase.from('suppliers').update(payload).eq('id', selected.value.id)
    if (error) throw error
    const idx = (suppliers.value as any[]).findIndex((s: any) => s.id === selected.value.id)
    if (idx !== -1) Object.assign((suppliers.value as any[])[idx], payload)
    showEdit.value = false
    drawChart()
  } catch (e: any) { editError.value = e.message } finally { saving.value = false }
}

async function handleDocUpload() {
  if (!docForm.supplier_id || !docForm.name || !docForm.file) {
    docUploadError.value = 'Supplier, document name and file are required.'
    return
  }
  uploadingDoc.value = true; docUploadError.value = ''
  try {
    let filePath = null
    let fileUrl = null

    // Try storage upload — falls back gracefully if bucket missing
    const path = `supplier-docs/${docForm.supplier_id}/${Date.now()}_${docForm.file.name}`
    const { data: storageData, error: storageErr } = await supabase.storage
      .from('supplier-documents')
      .upload(path, docForm.file, { upsert: true })

    if (!storageErr) {
      filePath = path
      const { data: urlData } = supabase.storage.from('supplier-documents').getPublicUrl(path)
      fileUrl = urlData?.publicUrl ?? null
    } else if (!storageErr.message?.includes('Bucket not found') && !storageErr.message?.includes('bucket')) {
      throw storageErr
    }
    // If bucket not found, continue saving metadata only

    const { error: dbErr } = await supabase.from('supplier_documents').insert({
      supplier_id: docForm.supplier_id,
      name: docForm.name,
      doc_type: docForm.doc_type,
      issue_date: docForm.issue_date || null,
      expiry_date: docForm.expiry_date || null,
      file_path: filePath,
      file_name: docForm.file.name,
    })
    if (dbErr) throw dbErr
    await fetchDocs()
    showDocUpload.value = false

    if (!filePath) {
      alert('Document record saved. Note: File storage bucket is not configured — only metadata was saved. Create a "supplier-documents" bucket in Supabase Storage to enable file uploads.')
    }
  } catch (e: any) { docUploadError.value = e.message } finally { uploadingDoc.value = false }
}

async function downloadDoc(doc: any) {
  if (!doc.file_path) {
    alert('No file stored for this document. The storage bucket may not be configured.')
    return
  }
  const { data } = supabase.storage.from('supplier-documents').getPublicUrl(doc.file_path)
  window.open(data.publicUrl, '_blank')
}

async function deleteDoc(doc: any) {
  if (!confirm(`Delete "${doc.name}"?`)) return
  await supabase.storage.from('supplier-documents').remove([doc.file_path])
  await supabase.from('supplier_documents').delete().eq('id', doc.id)
  await fetchDocs()
}

async function handleCreateCapa() {
  if (!capaForm.id || !capaForm.supplier_id || !capaForm.description) {
    capaError.value = 'ID, Supplier and Description are required.'; return
  }
  creatingCapa.value = true; capaError.value = ''
  try {
    const supplier = (suppliers.value as any[]).find((s: any) => s.id === capaForm.supplier_id)
    const { error } = await supabase.from('non_conformances').insert({
      id: capaForm.id,
      category: capaForm.category,
      severity: capaForm.severity,
      description: capaForm.description,
      status: 'open',
      date_reported: new Date().toISOString().split('T')[0],
      due_date: capaForm.due_date || null,
      supplier_id: capaForm.supplier_id || null,
      linked_type: capaForm.linked_type || null,
      linked_id: capaForm.linked_id || null,
      supplier_name: supplier?.name ?? null,
    })
    if (error) throw error
    await fetchCapas()
    showCreateCapa.value = false
  } catch (e: any) { capaError.value = e.message } finally { creatingCapa.value = false }
}

async function updateCapaStatus() {
  if (!selectedCapa.value) return
  await supabase.from('non_conformances').update({ status: selectedCapa.value.status }).eq('id', selectedCapa.value.id)
}

async function saveCapaDetail() {
  if (!selectedCapa.value) return
  await supabase.from('non_conformances').update({
    status: selectedCapa.value.status,
    resolution_notes: selectedCapa.value.resolution_notes,
  }).eq('id', selectedCapa.value.id)
  await fetchCapas()
  showCapaDetail.value = false
}

function openCreateDelivery() {
  const year = new Date().getFullYear()
  const rand = String(Math.floor(Math.random() * 9000) + 1000)
  const today = new Date().toISOString().split('T')[0]
  Object.assign(deliveryForm, {
    id: `DEL-${year}-${rand}`,
    supplier_id: '', material: '', quantity: '',
    received_date: today, on_time: null,
    qc_result: '', status: 'received', notes: '',
  })
  deliveryError.value = ''
  showCreateDelivery.value = true
}

async function handleCreateDelivery() {
  if (!deliveryForm.supplier_id || !deliveryForm.material || !deliveryForm.received_date) {
    deliveryError.value = 'Supplier, material and received date are required.'
    return
  }
  creatingDelivery.value = true; deliveryError.value = ''
  try {
    const { error } = await supabase.from('deliveries').insert({
      id:            deliveryForm.id,
      supplier_id:   deliveryForm.supplier_id,
      material:      deliveryForm.material,
      quantity:      deliveryForm.quantity || null,
      received_date: deliveryForm.received_date,
      on_time:       deliveryForm.on_time,
      qc_result:     deliveryForm.qc_result || null,
      status:        deliveryForm.status,
      notes:         deliveryForm.notes || null,
    })
    if (error) throw error

    // If QC failed, auto-update supplier late_deliveries count
    if (deliveryForm.on_time === false) {
      const supplier = (suppliers.value as any[]).find((s: any) => s.id === deliveryForm.supplier_id)
      if (supplier) {
        const newCount = (supplier.late_deliveries ?? 0) + 1
        await supabase.from('suppliers').update({ late_deliveries: newCount }).eq('id', deliveryForm.supplier_id)
      }
    }

    await fetchDeliveries()
    showCreateDelivery.value = false
  } catch (e: any) {
    deliveryError.value = e.message
  } finally {
    creatingDelivery.value = false
  }
}

function exportCSV() {
  const rows = [
    ['ID', 'Name', 'Category', 'Country', 'Status', 'Quality Score', 'Rejection Rate', 'Risk Score', 'Risk Level', 'Cert Expiry', 'Next Audit', 'Open CAPAs'],
    ...(suppliers.value as any[]).map((s: any) => [
      s.id, s.name, s.category ?? '', s.country ?? '', s.status ?? '',
      s.quality_score ?? '', s.rejection_rate ?? '', computeRiskScore(s), getRiskClass(s),
      s.cert_expiry_date ?? '', s.next_audit_date ?? '', s.open_capas ?? 0,
    ])
  ]
  const csv  = rows.map(r => r.map(String).map(v => `"${v}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a'); a.href = url
  a.download = `suppliers-asl-${new Date().toISOString().split('T')[0]}.csv`
  a.click(); URL.revokeObjectURL(url)
}

// ── Lifecycle ──────────────────────────────────────────────────────────────
onMounted(async () => {
  await Promise.all([fetchSuppliers(), fetchDeliveries(), fetchDocs(), fetchCapas()])
  drawChart()
})

watch(activeTab, async (val) => {
  if (val === 'deliveries') await fetchDeliveries()
  if (val === 'documents') await fetchDocs()
  if (val === 'capas') await fetchCapas()
})

watch(suppliers, () => { drawChart() }, { deep: true })
</script>