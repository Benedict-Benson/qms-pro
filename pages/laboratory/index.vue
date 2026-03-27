<template>
  <div>
    <!-- ═══════════════════════════════════════════════
         PAGE HEADER
    ═══════════════════════════════════════════════ -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Laboratory Management</h1>
        <p class="page-subtitle">Sample registration, testing, results, reports &amp; audit trail</p>
      </div>
      <div class="flex gap-2">
        <button class="btn-outline text-[13px]" @click="exportCSV">⬇ Export CSV</button>
        <button class="btn-primary" @click="openCreate">+ Register Sample</button>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════
         STATS
    ═══════════════════════════════════════════════ -->
    <div class="grid grid-cols-4 gap-4 mb-6">
      <StatCard label="Tests Pending" :value="String(stats.pending)" color="orange">
        <template #icon>
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
          </svg>
        </template>
      </StatCard>
      <StatCard label="Completed Today" :value="String(stats.completedToday)" color="green">
        <template #icon>
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </template>
      </StatCard>
      <StatCard label="Overdue" :value="String(stats.overdue)" color="red">
        <template #icon>
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </template>
      </StatCard>
      <StatCard label="Pass Rate" :value="stats.passRate" color="blue">
        <template #icon>
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
          </svg>
        </template>
      </StatCard>
    </div>

    <!-- ═══════════════════════════════════════════════
         TABS
    ═══════════════════════════════════════════════ -->
    <div class="flex gap-1 mb-5 border-b border-slate-200">
      <button
        v-for="tab in tabs"
        :key="tab.value"
        class="px-4 py-2.5 text-[13px] font-medium border-b-2 -mb-px transition-colors"
        :class="activeTab === tab.value
          ? 'border-blue-600 text-blue-600'
          : 'border-transparent text-slate-500 hover:text-slate-700'"
        @click="activeTab = tab.value"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- ═══════════════════════════════════════════════
         TAB: TEST QUEUE
    ═══════════════════════════════════════════════ -->
    <div v-if="activeTab === 'queue'" class="card">
      <!-- Toolbar -->
      <div class="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h3 class="card-title mb-0">Lab Test Queue ({{ filteredTests.length }})</h3>
        <div class="flex gap-2 flex-wrap">
          <div class="relative">
            <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input v-model="qSearch" class="qms-input pl-8 w-48 text-[13px]" placeholder="Search..." />
          </div>
          <select v-model="qStatus" class="qms-select text-[13px]">
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="overdue">Overdue</option>
          </select>
          <select v-model="qResult" class="qms-select text-[13px]">
            <option value="">All results</option>
            <option value="pass">Pass</option>
            <option value="fail">Fail</option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="py-12 text-center text-slate-400">Loading tests...</div>

      <div v-else-if="filteredTests.length === 0" class="py-16 text-center">
        <svg class="w-12 h-12 mx-auto text-slate-300 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2v-4M9 21H5a2 2 0 0 1-2-2v-4m0 0h18"/></svg>
        <p class="text-slate-500 font-semibold mb-3">No tests found</p>
        <button class="btn-primary text-[13px]" @click="openCreate">+ Register Sample</button>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="qms-table">
          <thead>
            <tr>
              <th>Batch ID</th>
              <th>Product</th>
              <th>Test Type</th>
              <th>Method</th>
              <th>Instrument</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Result</th>
              <th>Value</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in filteredTests" :key="t.id" class="hover:bg-slate-50/70 group">
              <td class="font-mono text-[12.5px] font-semibold text-slate-700">{{ t.batch_id ?? '—' }}</td>
              <td class="text-[13px]">{{ t.product ?? '—' }}</td>
              <td class="text-[13px] max-w-[140px] truncate" :title="t.test_type">{{ t.test_type }}</td>
              <td class="font-mono text-[11px] text-blue-600">{{ getMethod(t.product, t.test_type) }}</td>
              <td class="text-[12.5px] text-slate-500">{{ t.instrument_name ?? '—' }}</td>
              <td>
                <span
                  class="text-[12.5px]"
                  :class="isOverdue(t.due_date) && t.status !== 'completed'
                    ? 'text-red-500 font-semibold'
                    : 'text-slate-500'"
                >
                  {{ t.due_date ?? '—' }}
                </span>
              </td>
              <td>
                <span
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold"
                  :class="{
                    'bg-amber-100 text-amber-700': t.status === 'pending',
                    'bg-blue-100 text-blue-700':   t.status === 'in_progress',
                    'bg-emerald-100 text-emerald-700': t.status === 'completed',
                    'bg-red-100 text-red-700':     t.status === 'overdue',
                  }"
                >
                  {{ statusLabel(t.status) }}
                </span>
              </td>
              <td>
                <span
                  v-if="t.result"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold"
                  :class="t.result === 'pass'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-red-100 text-red-700'"
                >
                  {{ t.result === 'pass' ? '✓ PASS' : '✗ FAIL' }}
                </span>
                <span v-else class="text-slate-300 text-[12px]">—</span>
              </td>
              <td class="text-[12.5px] text-slate-600 font-mono">
                <span v-if="t.actual_value !== null && t.actual_value !== undefined">
                  {{ t.actual_value }}<span class="text-slate-400 text-[11px]"> {{ getUnit(t.product, t.test_type) }}</span>
                </span>
                <span v-else class="text-slate-300">—</span>
              </td>
              <td class="text-right">
                <div class="flex items-center justify-end gap-2">
                  <!-- Start / Enter Results / View -->
                  <button
                    class="text-blue-600 text-[12.5px] font-medium hover:underline"
                    @click="openEnterResults(t)"
                  >
                    {{ t.status === 'pending' ? 'Start' : t.status === 'in_progress' ? 'Enter Results' : 'View / Edit' }}
                  </button>
                  <!-- Retest -->
                  <template v-if="t.result === 'fail'">
                    <span class="text-slate-300">|</span>
                    <button class="text-amber-600 text-[12.5px] font-medium hover:underline" @click="openRetest(t)">
                      Retest
                    </button>
                  </template>
                  <!-- PDF -->
                  <template v-if="t.result">
                    <span class="text-slate-300">|</span>
                    <button class="text-slate-500 text-[12.5px] font-medium hover:text-emerald-600 hover:underline" @click="generatePDF(t)">
                      PDF
                    </button>
                  </template>
                  <!-- Delete -->
                  <span class="text-slate-300">|</span>
                  <button class="text-slate-400 text-[12.5px] hover:text-red-500" title="Delete" @click="deleteTest(t)">✕</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════
         TAB: TEST METHOD LIBRARY
    ═══════════════════════════════════════════════ -->
    <div v-else-if="activeTab === 'methods'" class="card">
      <div class="flex items-center justify-between mb-5">
        <h3 class="card-title mb-0">Test Method Library ({{ specs.length }} specs)</h3>
        <button class="btn-primary text-[12.5px]" @click="openAddSpec(null)">+ Add Specification</button>
      </div>

      <div v-if="loadingSpecs" class="py-8 text-center text-slate-400">Loading...</div>
      <div v-else-if="specs.length === 0" class="py-12 text-center text-slate-400">
        No specifications yet. Add your first one.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="qms-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Test Type</th>
              <th>Method Standard</th>
              <th>Min Value</th>
              <th>Max Value</th>
              <th>Unit</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in specs" :key="s.id" class="hover:bg-slate-50/70">
              <td class="font-semibold text-[13px]">{{ s.product }}</td>
              <td class="text-[13px]">{{ s.test_type }}</td>
              <td class="font-mono text-[12px] text-blue-600 font-semibold">{{ s.method ?? '—' }}</td>
              <td class="text-[13px] font-mono">{{ s.min_value ?? '—' }}</td>
              <td class="text-[13px] font-mono">{{ s.max_value ?? '—' }}</td>
              <td class="text-[12.5px] text-slate-500">{{ s.unit ?? '—' }}</td>
              <td class="text-right">
                <div class="flex items-center justify-end gap-2">
                  <button class="text-blue-600 text-[12.5px] hover:underline" @click="openAddSpec(s)">Edit</button>
                  <span class="text-slate-300">|</span>
                  <button class="text-red-500 text-[12.5px] hover:underline" @click="deleteSpec(s)">Delete</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════
         TAB: CHAIN OF CUSTODY
    ═══════════════════════════════════════════════ -->
    <div v-else-if="activeTab === 'custody'" class="card">
      <div class="flex items-center justify-between mb-4">
        <h3 class="card-title mb-0">Chain of Custody Audit Log</h3>
        <button class="btn-outline text-[12.5px]" @click="exportCustodyCSV">⬇ Export</button>
      </div>
      <div class="overflow-x-auto">
        <table class="qms-table">
          <thead>
            <tr>
              <th>Batch</th>
              <th>Product</th>
              <th>Test Type</th>
              <th>Instrument</th>
              <th>Requested By</th>
              <th>Custody Note</th>
              <th>Tested At</th>
              <th>Result</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in allTests" :key="t.id" class="hover:bg-slate-50/70">
              <td class="font-mono text-[12.5px] font-semibold">{{ t.batch_id ?? '—' }}</td>
              <td class="text-[13px]">{{ t.product ?? '—' }}</td>
              <td class="text-[13px]">{{ t.test_type }}</td>
              <td class="text-[12.5px] text-slate-500">{{ t.instrument_name ?? '—' }}</td>
              <td class="text-[12.5px] text-slate-500">—</td>
              <td class="text-[12px] text-slate-500 max-w-[180px] truncate" :title="t.chain_of_custody ?? ''">
                {{ t.chain_of_custody ?? '—' }}
              </td>
              <td class="text-[12px] text-slate-500 whitespace-nowrap">
                {{ t.tested_at ? new Date(t.tested_at).toLocaleString() : '—' }}
              </td>
              <td>
                <span
                  v-if="t.result"
                  class="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold"
                  :class="t.result === 'pass' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'"
                >
                  {{ t.result === 'pass' ? '✓ PASS' : '✗ FAIL' }}
                </span>
                <span v-else class="text-slate-300 text-[12px]">Pending</span>
              </td>
              <td class="font-mono text-[12.5px]">
                {{ t.actual_value !== null && t.actual_value !== undefined ? `${t.actual_value} ${getUnit(t.product, t.test_type)}` : '—' }}
              </td>
            </tr>
            <tr v-if="allTests.length === 0">
              <td colspan="9" class="text-center py-8 text-slate-400">No records yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════
         TAB: RESULTS SUMMARY
    ═══════════════════════════════════════════════ -->
    <div v-else class="space-y-5">
      <!-- Pass/Fail breakdown by product -->
      <div class="card">
        <h3 class="card-title">Pass / Fail Breakdown by Product</h3>
        <div class="overflow-x-auto">
          <table class="qms-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Total Tests</th>
                <th>Passed</th>
                <th>Failed</th>
                <th>Pending</th>
                <th>Pass Rate</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in summaryByProduct" :key="row.product" class="hover:bg-slate-50/70">
                <td class="font-semibold text-[13px]">{{ row.product }}</td>
                <td class="text-[13px] font-mono">{{ row.total }}</td>
                <td>
                  <span class="text-emerald-600 font-semibold font-mono text-[13px]">{{ row.passed }}</span>
                </td>
                <td>
                  <span class="text-red-600 font-semibold font-mono text-[13px]">{{ row.failed }}</span>
                </td>
                <td class="text-slate-400 font-mono text-[13px]">{{ row.pending }}</td>
                <td>
                  <div class="flex items-center gap-2">
                    <div class="flex-1 bg-slate-100 rounded-full h-1.5 w-24">
                      <div
                        class="h-1.5 rounded-full transition-all"
                        :class="row.rate >= 80 ? 'bg-emerald-500' : row.rate >= 60 ? 'bg-amber-500' : 'bg-red-500'"
                        :style="{ width: row.rate + '%' }"
                      />
                    </div>
                    <span class="text-[13px] font-semibold text-slate-600">{{ row.rate }}%</span>
                  </div>
                </td>
              </tr>
              <tr v-if="summaryByProduct.length === 0">
                <td colspan="6" class="text-center py-8 text-slate-400">No data yet.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Recent failures -->
      <div class="card">
        <h3 class="card-title">Recent Failures Requiring Action</h3>
        <div class="space-y-2.5">
          <div
            v-for="t in recentFailures"
            :key="t.id"
            class="flex items-center justify-between px-4 py-3 bg-red-50 border border-red-200 rounded-xl"
          >
            <div>
              <p class="text-[13px] font-semibold text-red-800">{{ t.test_type }} — {{ t.product ?? 'Unknown' }}</p>
              <p class="text-[12px] text-red-600 mt-0.5">
                Batch: {{ t.batch_id ?? '—' }} · Value: {{ t.actual_value ?? '—' }} {{ getUnit(t.product, t.test_type) }}
                · {{ t.tested_at ? new Date(t.tested_at).toLocaleDateString() : '' }}
              </p>
            </div>
            <div class="flex gap-2">
              <button class="text-[12.5px] text-amber-600 font-medium hover:underline" @click="openRetest(t)">Retest</button>
              <button class="text-[12.5px] text-blue-600 font-medium hover:underline" @click="generatePDF(t)">PDF</button>
            </div>
          </div>
          <p v-if="recentFailures.length === 0" class="text-slate-400 text-[13px] py-4 text-center">No recent failures.</p>
        </div>
      </div>
    </div>

    <!-- ═══════════════════════════════════════════════
         MODAL: REGISTER SAMPLE
    ═══════════════════════════════════════════════ -->
    <QmsModal v-model="showCreate" title="Register Lab Sample" :max-width="560">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="lab-label">Batch ID <span class="text-slate-400 font-normal">(optional)</span></label>
            <input v-model="cf.batch_id" class="qms-input" placeholder="e.g. B-2350" />
          </div>
          <div>
            <label class="lab-label">Product</label>
            <select v-model="cf.product" class="qms-select w-full" @change="onCFChange">
              <option value="">— Select product —</option>
              <option v-for="p in productOptions" :key="p">{{ p }}</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="lab-label">Test Type</label>
            <select v-model="cf.test_type" class="qms-select w-full" @change="onCFChange">
              <option v-for="t in testTypeOptions" :key="t">{{ t }}</option>
            </select>
          </div>
          <div>
            <label class="lab-label">Due Date</label>
            <input v-model="cf.due_date" type="date" class="qms-input" />
          </div>
        </div>

        <div>
          <label class="lab-label">Instrument / Equipment</label>
          <select v-model="cf.instrument_id" class="qms-select w-full" @change="onCFInstrumentChange">
            <option value="">— No instrument assigned —</option>
            <option v-for="eq in equipment" :key="eq.id" :value="eq.id">{{ eq.name }}</option>
          </select>
        </div>

        <!-- Spec banner -->
        <div
          v-if="cfMatchedSpec"
          class="flex items-start gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-xl"
        >
          <svg class="w-4 h-4 text-blue-500 mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <div class="text-[12.5px] text-blue-700">
            <span class="font-semibold">Spec auto-loaded:</span>
            {{ cfMatchedSpec.method }} &nbsp;·&nbsp;
            Pass range: <strong>{{ cfMatchedSpec.min_value }} – {{ cfMatchedSpec.max_value }} {{ cfMatchedSpec.unit }}</strong>
          </div>
        </div>
        <div v-else-if="cf.product && cf.test_type" class="flex items-start gap-3 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl">
          <svg class="w-4 h-4 text-amber-500 mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>
          <div class="text-[12.5px] text-amber-700">
            No spec defined for this combination.
            <button class="underline font-semibold ml-1" @click="showCreate = false; openAddSpec(null)">Add specification →</button>
          </div>
        </div>

        <div>
          <label class="lab-label">Chain of Custody Note</label>
          <input v-model="cf.chain_of_custody" class="qms-input" placeholder="e.g. Sample collected at 08:30, transferred at 08:45" />
        </div>

        <div v-if="createError" class="text-[12.5px] text-red-600 bg-red-50 px-3 py-2.5 rounded-lg border border-red-200">
          {{ createError }}
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreate = false">Cancel</button>
        <button class="btn-primary" :disabled="creating" @click="handleCreate">
          {{ creating ? 'Registering...' : 'Register Sample' }}
        </button>
      </template>
    </QmsModal>

    <!-- ═══════════════════════════════════════════════
         MODAL: ENTER RESULTS
    ═══════════════════════════════════════════════ -->
    <QmsModal v-if="selected" v-model="showResults" title="Enter Test Results" :max-width="620">
      <div class="space-y-5">

        <!-- Info cards -->
        <div class="grid grid-cols-4 gap-2.5">
          <div class="bg-slate-50 rounded-xl p-3">
            <p class="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Batch</p>
            <p class="font-mono text-[13px] font-bold text-slate-700">{{ selected.batch_id ?? '—' }}</p>
          </div>
          <div class="bg-slate-50 rounded-xl p-3">
            <p class="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Product</p>
            <p class="text-[12.5px] font-semibold text-slate-700">{{ selected.product ?? '—' }}</p>
          </div>
          <div class="bg-slate-50 rounded-xl p-3">
            <p class="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Method</p>
            <p class="font-mono text-[11.5px] text-blue-600">{{ getMethod(selected.product, selected.test_type) }}</p>
          </div>
          <div class="bg-slate-50 rounded-xl p-3">
            <p class="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Test Type</p>
            <p class="text-[12px] text-slate-700">{{ selected.test_type }}</p>
          </div>
        </div>

        <!-- Spec / auto-check band -->
        <div
          class="flex items-center justify-between px-4 py-3 rounded-xl border text-[12.5px] transition-colors"
          :class="resultAutoFlag === 'pass'
            ? 'bg-emerald-50 border-emerald-300'
            : resultAutoFlag === 'fail'
              ? 'bg-red-50 border-red-300'
              : 'bg-slate-50 border-slate-200'"
        >
          <div v-if="selectedSpec" class="text-slate-600">
            <span class="font-semibold">Acceptance Range:</span>
            {{ selectedSpec.min_value }} – {{ selectedSpec.max_value }}
            <span class="text-slate-400 ml-1">{{ selectedSpec.unit }}</span>
          </div>
          <div v-else class="text-amber-600 font-medium">⚠ No spec — result must be set manually</div>
          <div v-if="resultAutoFlag" class="font-bold text-[13px]" :class="resultAutoFlag === 'pass' ? 'text-emerald-700' : 'text-red-700'">
            {{ resultAutoFlag === 'pass' ? '✓ Within Spec' : '✗ Out of Spec' }}
          </div>
          <div v-else class="text-slate-400 text-[12px]">Enter value to auto-check</div>
        </div>

        <hr class="border-slate-100" />

        <!-- Value + instrument -->
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="lab-label">
              Actual Measured Value
              <span v-if="selectedSpec" class="text-slate-400 font-normal ml-1">({{ selectedSpec.unit }})</span>
            </label>
            <input
              v-model="rf.actual_value"
              type="number"
              step="0.001"
              class="qms-input text-base font-semibold"
              placeholder="0.00"
              @input="onActualInput"
            />
          </div>
          <div>
            <label class="lab-label">Instrument Used</label>
            <select v-model="rf.instrument_id" class="qms-select w-full" @change="onRFInstrumentChange">
              <option value="">— No instrument —</option>
              <option v-for="eq in equipment" :key="eq.id" :value="eq.id">{{ eq.name }}</option>
            </select>
          </div>
        </div>

        <!-- Big PASS / FAIL -->
        <div>
          <label class="lab-label">
            Result
            <span class="text-slate-400 font-normal">(required)</span>
          </label>
          <div class="grid grid-cols-2 gap-3">
            <button
              type="button"
              class="py-5 rounded-xl border-2 font-bold text-[16px] flex flex-col items-center gap-1.5 transition-all"
              :class="rf.result === 'pass'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-md'
                : 'border-slate-200 bg-white text-slate-400 hover:border-emerald-300'"
              @click.stop.prevent="rf.result = 'pass'"
            >
              <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
              PASS
            </button>
            <button
              type="button"
              class="py-5 rounded-xl border-2 font-bold text-[16px] flex flex-col items-center gap-1.5 transition-all"
              :class="rf.result === 'fail'
                ? 'border-red-500 bg-red-50 text-red-700 shadow-md'
                : 'border-slate-200 bg-white text-slate-400 hover:border-red-300'"
              @click.stop.prevent="rf.result = 'fail'"
            >
              <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              FAIL
            </button>
          </div>
        </div>

        <!-- Notes -->
        <div>
          <label class="lab-label">Chain of Custody / Notes</label>
          <textarea
            v-model="rf.notes"
            class="qms-input resize-none"
            rows="2"
            placeholder="Record observations, deviations, conditions..."
          />
        </div>

        <div v-if="saveError" class="text-[12.5px] text-red-600 bg-red-50 px-3 py-2.5 rounded-lg border border-red-200">
          {{ saveError }}
        </div>
      </div>

      <template #footer>
        <div class="flex w-full items-center justify-between">
          <button
            v-if="selected.result === 'fail'"
            type="button"
            class="btn-outline text-amber-600 border-amber-300 text-[12.5px]"
            @click.prevent="openRetest(selected); showResults = false"
          >
            🔁 Request Retest
          </button>
          <div v-else />
          <div class="flex gap-3">
            <button class="btn-outline" @click="showResults = false">Cancel</button>
            <button
              type="button"
              class="btn-primary min-w-[140px]"
              :class="{ 'opacity-50 cursor-not-allowed': !rf.result }"
              :disabled="saving"
              @click.stop.prevent="handleSaveResult"
            >
              <span v-if="saving">Saving...</span>
              <span v-else-if="rf.result === 'pass'">✓ Save as PASS</span>
              <span v-else-if="rf.result === 'fail'">✗ Save as FAIL</span>
              <span v-else class="text-[12px]">Select result first</span>
            </button>
          </div>
        </div>
      </template>
    </QmsModal>

    <!-- ═══════════════════════════════════════════════
         MODAL: ADD / EDIT SPECIFICATION
    ═══════════════════════════════════════════════ -->
    <QmsModal v-model="showSpecModal" :title="editingSpec ? 'Edit Specification' : 'Add Specification'" :max-width="500">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="lab-label">Product</label>
            <select v-model="specForm.product" class="qms-select w-full">
              <option v-for="p in productOptions" :key="p">{{ p }}</option>
            </select>
          </div>
          <div>
            <label class="lab-label">Test Type</label>
            <select v-model="specForm.test_type" class="qms-select w-full">
              <option v-for="t in testTypeOptions" :key="t">{{ t }}</option>
            </select>
          </div>
        </div>
        <div>
          <label class="lab-label">Method Standard</label>
          <input v-model="specForm.method" class="qms-input" placeholder="e.g. ISO 4833, AOAC 2003.01, IDF 100" />
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="lab-label">Min Value</label>
            <input v-model="specForm.min_value" type="number" step="0.001" class="qms-input" placeholder="0" />
          </div>
          <div>
            <label class="lab-label">Max Value</label>
            <input v-model="specForm.max_value" type="number" step="0.001" class="qms-input" placeholder="100" />
          </div>
          <div>
            <label class="lab-label">Unit</label>
            <input v-model="specForm.unit" class="qms-input" placeholder="pH / CFU/ml / %" />
          </div>
        </div>
        <div v-if="specError" class="text-[12.5px] text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">
          {{ specError }}
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showSpecModal = false">Cancel</button>
        <button class="btn-primary" :disabled="savingSpec" @click.prevent="handleSaveSpec">
          {{ savingSpec ? 'Saving...' : editingSpec ? 'Update Specification' : 'Add Specification' }}
        </button>
      </template>
    </QmsModal>

    <!-- ═══════════════════════════════════════════════
         MODAL: RETEST
    ═══════════════════════════════════════════════ -->
    <QmsModal v-if="retestSource" v-model="showRetest" title="Request Retest" :max-width="460">
      <div class="space-y-4">
        <div class="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <svg class="w-5 h-5 text-amber-500 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>
          <div>
            <p class="text-[13px] font-semibold text-amber-800">
              Failed: {{ retestSource.test_type }} — {{ retestSource.product ?? '—' }}
            </p>
            <p class="text-[12px] text-amber-600 mt-0.5">
              Batch: {{ retestSource.batch_id ?? '—' }} &nbsp;·&nbsp;
              Actual value: <strong>{{ retestSource.actual_value ?? '—' }}</strong> {{ getUnit(retestSource.product, retestSource.test_type) }}
            </p>
          </div>
        </div>
        <div>
          <label class="lab-label">Retest Due Date</label>
          <input v-model="retestForm.due_date" type="date" class="qms-input" />
        </div>
        <div>
          <label class="lab-label">Reason for Retest <span class="text-red-500">*</span></label>
          <textarea
            v-model="retestForm.reason"
            class="qms-input resize-none"
            rows="3"
            placeholder="e.g. Suspected sample contamination, instrument calibration issue, fresh sample required..."
          />
        </div>
        <div v-if="retestError" class="text-[12.5px] text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">
          {{ retestError }}
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showRetest = false">Cancel</button>
        <button class="btn-primary" :disabled="retesting" @click.prevent="handleRetest">
          {{ retesting ? 'Creating...' : 'Create Retest' }}
        </button>
      </template>
    </QmsModal>

    <!-- ═══════════════════════════════════════════════
         TOAST
    ═══════════════════════════════════════════════ -->
    <div
      v-if="toast.show"
      class="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-[13px] font-medium"
      :class="toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'"
    >
      {{ toast.message }}
    </div>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'Laboratory — QMS Pro' })
const supabase = useSupabaseClient() as any
const user     = useSupabaseUser()
const fmt      = useFormatters()

// ─────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────
const productOptions = [
  'Whole Milk', 'Greek Yogurt', 'Cheddar Cheese',
  'Butter', 'Heavy Cream', 'Skim Milk',
]
const testTypeOptions = [
  'Microbiological Analysis', 'pH and Acidity Test',
  'Chemical Analysis', 'Physical Testing',
  'Fat Content', 'Moisture Content',
]

// ─────────────────────────────────────────────────────────────────
// TABS
// ─────────────────────────────────────────────────────────────────
const activeTab = ref('queue')
const tabs = [
  { label: 'Test Queue',       value: 'queue'   },
  { label: 'Method Library',   value: 'methods' },
  { label: 'Chain of Custody', value: 'custody' },
  { label: 'Results Summary',  value: 'summary' },
]

// ─────────────────────────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────────────────────────
const loading      = ref(false)
const loadingSpecs = ref(false)
const allTests     = ref<any[]>([])
const specs        = ref<any[]>([])
const equipment    = ref<any[]>([])
const stats        = ref({ pending: 0, completedToday: 0, overdue: 0, passRate: '0%' })

// Filters
const qSearch = ref('')
const qStatus = ref('')
const qResult = ref('')

// Toast
const toast = reactive({ show: false, message: '', type: 'success' as 'success' | 'error' })
function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.message = message; toast.type = type; toast.show = true
  setTimeout(() => { toast.show = false }, 3000)
}

// ─────────────────────────────────────────────────────────────────
// COMPUTED
// ─────────────────────────────────────────────────────────────────
const filteredTests = computed(() => {
  let r = allTests.value
  if (qSearch.value) {
    const s = qSearch.value.toLowerCase()
    r = r.filter((t: any) =>
      t.batch_id?.toLowerCase().includes(s) ||
      t.test_type?.toLowerCase().includes(s) ||
      t.product?.toLowerCase().includes(s) ||
      t.instrument_name?.toLowerCase().includes(s)
    )
  }
  if (qStatus.value) r = r.filter((t: any) => t.status === qStatus.value)
  if (qResult.value) r = r.filter((t: any) => t.result === qResult.value)
  return r
})

const summaryByProduct = computed(() => {
  const map: Record<string, { total: number; passed: number; failed: number; pending: number }> = {}
  for (const t of allTests.value) {
    const p = t.product ?? 'Unknown'
    if (!map[p]) map[p] = { total: 0, passed: 0, failed: 0, pending: 0 }
    map[p].total++
    if (t.result === 'pass')   map[p].passed++
    else if (t.result === 'fail') map[p].failed++
    else                       map[p].pending++
  }
  return Object.entries(map).map(([product, d]) => ({
    product,
    ...d,
    rate: d.passed + d.failed > 0
      ? Math.round((d.passed / (d.passed + d.failed)) * 100)
      : 0,
  }))
})

const recentFailures = computed(() =>
  allTests.value
    .filter((t: any) => t.result === 'fail')
    .slice(0, 6)
)

// ─────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────
function isOverdue(d?: string | null) {
  return !!d && d < new Date().toISOString().split('T')[0]
}
function statusLabel(s: string) {
  const m: Record<string, string> = {
    pending: 'Pending', in_progress: 'In Progress',
    completed: 'Completed', overdue: 'Overdue',
  }
  return m[s] ?? s
}
function getSpec(product?: string | null, testType?: string | null) {
  if (!product || !testType) return null
  return specs.value.find(
    (s: any) => s.product === product && s.test_type === testType
  ) ?? null
}
function getMethod(p?: string | null, tt?: string | null) { return getSpec(p, tt)?.method ?? '—' }
function getUnit(p?: string | null, tt?: string | null)   { return getSpec(p, tt)?.unit   ?? ''  }

// ─────────────────────────────────────────────────────────────────
// FETCH
// ─────────────────────────────────────────────────────────────────
async function fetchAll() {
  loading.value = true
  const { data, error } = await supabase
    .from('lab_tests')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) {
    console.error('fetchAll error:', error.message)
  } else {
    allTests.value = data ?? []
    calcStats()
  }
  loading.value = false
}

async function fetchSpecs() {
  loadingSpecs.value = true
  const { data } = await supabase.from('lab_specifications').select('*').order('product')
  specs.value = data ?? []
  loadingSpecs.value = false
}

async function fetchEquipment() {
  const { data } = await supabase.from('equipment').select('id, name').order('name')
  equipment.value = data ?? []
}

function calcStats() {
  const today     = new Date().toISOString().split('T')[0]
  const completed = allTests.value.filter((t: any) => t.status === 'completed')
  const todayDone = completed.filter((t: any) => t.tested_at?.startsWith(today))
  const passed    = completed.filter((t: any) => t.result === 'pass')
  stats.value = {
    pending:        allTests.value.filter((t: any) => ['pending', 'in_progress'].includes(t.status)).length,
    completedToday: todayDone.length,
    overdue:        allTests.value.filter((t: any) => t.status !== 'completed' && isOverdue(t.due_date)).length,
    passRate:       completed.length ? `${Math.round((passed.length / completed.length) * 100)}%` : '0%',
  }
}

// ─────────────────────────────────────────────────────────────────
// CREATE SAMPLE
// ─────────────────────────────────────────────────────────────────
const showCreate  = ref(false)
const creating    = ref(false)
const createError = ref('')
const cf          = reactive({
  batch_id: '', product: '', test_type: 'Microbiological Analysis',
  due_date: '', chain_of_custody: '', instrument_id: '', instrument_name: '',
})
const cfMatchedSpec = ref<any>(null)

function openCreate() {
  Object.assign(cf, {
    batch_id: '', product: '', test_type: 'Microbiological Analysis',
    due_date: '', chain_of_custody: '', instrument_id: '', instrument_name: '',
  })
  cfMatchedSpec.value = null
  createError.value   = ''
  showCreate.value    = true
}
function onCFChange() {
  cfMatchedSpec.value = getSpec(cf.product, cf.test_type)
}
function onCFInstrumentChange() {
  const eq = equipment.value.find((e: any) => e.id === cf.instrument_id)
  cf.instrument_name = eq?.name ?? ''
}
async function handleCreate() {
  createError.value = ''
  if (!cf.test_type) { createError.value = 'Test type is required.'; return }
  creating.value = true
  try {
    const { error } = await supabase.from('lab_tests').insert({
      batch_id:         cf.batch_id         || null,
      product:          cf.product          || null,
      test_type:        cf.test_type,
      due_date:         cf.due_date         || null,
      chain_of_custody: cf.chain_of_custody || null,
      instrument_id:    cf.instrument_id    || null,
      instrument_name:  cf.instrument_name  || null,
      status:           'pending',
    })
    if (error) throw new Error(error.message)
    await fetchAll()
    showCreate.value = false
    showToast('Sample registered successfully')
  } catch (e: any) {
    createError.value = e.message
    console.error('Lab create error:', e)
  } finally {
    creating.value = false
  }
}

// ─────────────────────────────────────────────────────────────────
// ENTER RESULTS
// ─────────────────────────────────────────────────────────────────
const showResults    = ref(false)
const selected       = ref<any>(null)
const selectedSpec   = ref<any>(null)
const resultAutoFlag = ref<'pass' | 'fail' | ''>('')
const saving         = ref(false)
const saveError      = ref('')
const rf             = reactive({
  result:          '' as 'pass' | 'fail' | '',
  actual_value:    '' as string | number,
  notes:           '',
  instrument_id:   '',
  instrument_name: '',
})

function openEnterResults(t: any) {
  selected.value     = t
  selectedSpec.value = getSpec(t.product, t.test_type)
  Object.assign(rf, {
    result:          (t.result as 'pass' | 'fail' | '') ?? '',
    actual_value:    t.actual_value ?? '',
    notes:           t.notes ?? '',
    instrument_id:   t.instrument_id   ?? '',
    instrument_name: t.instrument_name ?? '',
  })
  resultAutoFlag.value = ''
  if (rf.actual_value !== '') onActualInput()
  saveError.value   = ''
  showResults.value = true
}

function onActualInput() {
  if (!selectedSpec.value || rf.actual_value === '') {
    resultAutoFlag.value = ''
    return
  }
  const v   = parseFloat(String(rf.actual_value))
  const min = selectedSpec.value.min_value
  const max = selectedSpec.value.max_value
  const ok  = !isNaN(v)
    && (min == null || v >= min)
    && (max == null || v <= max)
  resultAutoFlag.value = ok ? 'pass' : 'fail'
  rf.result            = resultAutoFlag.value
}

function onRFInstrumentChange() {
  const eq = equipment.value.find((e: any) => e.id === rf.instrument_id)
  rf.instrument_name = eq?.name ?? ''
}

async function handleSaveResult() {
  saveError.value = ''
  if (!rf.result) {
    saveError.value = 'You must select PASS or FAIL before saving.'
    return
  }
  saving.value = true
  try {
    const updates: Record<string, any> = {
      result:           rf.result,
      status:           'completed',
      notes:            rf.notes            || null,
      actual_value:     rf.actual_value !== '' ? parseFloat(String(rf.actual_value)) : null,
      instrument_id:    rf.instrument_id    || null,
      instrument_name:  rf.instrument_name  || null,
      tested_at:        new Date().toISOString(),
      chain_of_custody: rf.notes || selected.value.chain_of_custody || null,
    }
    const { error } = await supabase
      .from('lab_tests')
      .update(updates)
      .eq('id', selected.value.id)
    if (error) throw new Error(error.message)
    await fetchAll()
    showResults.value = false
    showToast(`Test saved as ${rf.result.toUpperCase()}`)
  } catch (e: any) {
    saveError.value = e.message
  } finally {
    saving.value = false
  }
}

// ─────────────────────────────────────────────────────────────────
// RETEST
// ─────────────────────────────────────────────────────────────────
const showRetest   = ref(false)
const retestSource = ref<any>(null)
const retestForm   = reactive({ due_date: '', reason: '' })
const retestError  = ref('')
const retesting    = ref(false)

function openRetest(t: any) {
  retestSource.value  = t
  retestForm.due_date = ''
  retestForm.reason   = ''
  retestError.value   = ''
  showRetest.value    = true
}
async function handleRetest() {
  retestError.value = ''
  if (!retestForm.reason.trim()) {
    retestError.value = 'Please provide a reason for the retest.'
    return
  }
  retesting.value = true
  try {
    const { error } = await supabase.from('lab_tests').insert({
      batch_id:         retestSource.value.batch_id,
      product:          retestSource.value.product,
      test_type:        retestSource.value.test_type,
      due_date:         retestForm.due_date || null,
      chain_of_custody: `RETEST of ${retestSource.value.id.slice(0, 8).toUpperCase()}. Reason: ${retestForm.reason}`,
      status:           'pending',
      retest_of:        retestSource.value.id,
    })
    if (error) throw new Error(error.message)
    await fetchAll()
    showRetest.value = false
    showToast('Retest created — appears in queue as Pending')
  } catch (e: any) {
    retestError.value = e.message
  } finally {
    retesting.value = false
  }
}

// ─────────────────────────────────────────────────────────────────
// SPECIFICATIONS (Add + Edit + Delete)
// ─────────────────────────────────────────────────────────────────
const showSpecModal = ref(false)
const editingSpec   = ref<any>(null)
const savingSpec    = ref(false)
const specError     = ref('')
const specForm      = reactive({
  product: 'Whole Milk', test_type: 'pH and Acidity Test',
  method: '', min_value: '' as string | number, max_value: '' as string | number, unit: '',
})

function openAddSpec(existing: any) {
  editingSpec.value = existing
  if (existing) {
    Object.assign(specForm, {
      product:   existing.product,
      test_type: existing.test_type,
      method:    existing.method    ?? '',
      min_value: existing.min_value ?? '',
      max_value: existing.max_value ?? '',
      unit:      existing.unit      ?? '',
    })
  } else {
    Object.assign(specForm, {
      product: 'Whole Milk', test_type: 'pH and Acidity Test',
      method: '', min_value: '', max_value: '', unit: '',
    })
  }
  specError.value    = ''
  showSpecModal.value = true
}

async function handleSaveSpec() {
  specError.value = ''
  if (!specForm.product || !specForm.test_type) {
    specError.value = 'Product and test type are required.'
    return
  }
  savingSpec.value = true
  try {
    const payload = {
      product:   specForm.product,
      test_type: specForm.test_type,
      method:    specForm.method    || null,
      min_value: specForm.min_value !== '' ? parseFloat(String(specForm.min_value)) : null,
      max_value: specForm.max_value !== '' ? parseFloat(String(specForm.max_value)) : null,
      unit:      specForm.unit      || null,
    }
    let error: any
    if (editingSpec.value) {
      ;({ error } = await supabase
        .from('lab_specifications')
        .update(payload)
        .eq('id', editingSpec.value.id))
    } else {
      ;({ error } = await supabase.from('lab_specifications').insert(payload))
    }
    if (error) throw new Error(error.message)
    await fetchSpecs()
    showSpecModal.value = false
    showToast(editingSpec.value ? 'Specification updated' : 'Specification added')
  } catch (e: any) {
    specError.value = e.message
  } finally {
    savingSpec.value = false
  }
}

async function deleteSpec(s: any) {
  if (!confirm(`Delete spec: ${s.product} — ${s.test_type}?`)) return
  const { error } = await supabase.from('lab_specifications').delete().eq('id', s.id)
  if (error) { showToast(error.message, 'error'); return }
  await fetchSpecs()
  showToast('Specification deleted')
}

// ─────────────────────────────────────────────────────────────────
// DELETE TEST
// ─────────────────────────────────────────────────────────────────
async function deleteTest(t: any) {
  if (!confirm(`Delete test for batch ${t.batch_id ?? 'unknown'}?`)) return
  const { error } = await supabase.from('lab_tests').delete().eq('id', t.id)
  if (error) { showToast(error.message, 'error'); return }
  await fetchAll()
  showToast('Test deleted')
}

// ─────────────────────────────────────────────────────────────────
// EXPORT CSV
// ─────────────────────────────────────────────────────────────────
function exportCSV() {
  const rows = filteredTests.value
  if (!rows.length) { showToast('No data to export', 'error'); return }
  const headers = [
    'Batch ID', 'Product', 'Test Type', 'Method', 'Instrument',
    'Due Date', 'Status', 'Result', 'Actual Value', 'Unit',
    'Tested At', 'Chain of Custody', 'Notes',
  ]
  const lines = [
    headers.join(','),
    ...rows.map((t: any) => [
      t.batch_id ?? '',
      t.product ?? '',
      t.test_type,
      getMethod(t.product, t.test_type),
      t.instrument_name ?? '',
      t.due_date ?? '',
      t.status,
      t.result ?? '',
      t.actual_value ?? '',
      getUnit(t.product, t.test_type),
      t.tested_at ? new Date(t.tested_at).toLocaleString() : '',
      `"${(t.chain_of_custody ?? '').replace(/"/g, '""')}"`,
      `"${(t.notes ?? '').replace(/"/g, '""')}"`,
    ].join(',')),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
  const a    = document.createElement('a')
  a.href     = URL.createObjectURL(blob)
  a.download = `lab-results-${new Date().toISOString().split('T')[0]}.csv`
  a.click()
  showToast('CSV exported')
}

function exportCustodyCSV() {
  const headers = [
    'Batch ID', 'Product', 'Test Type', 'Instrument',
    'Requested By', 'Custody Note', 'Tested At', 'Result', 'Actual Value',
  ]
  const lines = [
    headers.join(','),
    ...allTests.value.map((t: any) => [
      t.batch_id ?? '',
      t.product ?? '',
      t.test_type,
      t.instrument_name ?? '',
      '',
      `"${(t.chain_of_custody ?? '').replace(/"/g, '""')}"`,
      t.tested_at ? new Date(t.tested_at).toLocaleString() : '',
      t.result ?? '',
      t.actual_value ?? '',
    ].join(',')),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
  const a    = document.createElement('a')
  a.href     = URL.createObjectURL(blob)
  a.download = `chain-of-custody-${new Date().toISOString().split('T')[0]}.csv`
  a.click()
  showToast('Custody log exported')
}

// ─────────────────────────────────────────────────────────────────
// PDF REPORT
// ─────────────────────────────────────────────────────────────────
function generatePDF(t: any) {
  const spec       = getSpec(t.product, t.test_type)
  const isPass     = t.result === 'pass'
  const rc         = isPass ? '#16a34a' : '#dc2626'
  const rbg        = isPass ? '#f0fdf4' : '#fef2f2'
  const specRange  = spec
    ? `${spec.min_value} – ${spec.max_value} ${spec.unit}`
    : 'No specification defined'
  const actualDisp = (t.actual_value !== null && t.actual_value !== undefined)
    ? `${t.actual_value} ${spec?.unit ?? ''}`
    : 'Not recorded'
  const now       = new Date().toLocaleString()
  const testedAt  = t.tested_at ? new Date(t.tested_at).toLocaleString() : '—'

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Lab Report – ${t.batch_id ?? t.id.slice(0,8)}</title>
<style>
@page { size: A4; margin: 22mm 18mm; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: Arial, Helvetica, sans-serif; font-size: 13px; color: #0f172a; }

.header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 16px; border-bottom: 3px solid #1e40af; margin-bottom: 24px; }
.brand { font-size: 24px; font-weight: 900; color: #1e40af; letter-spacing: -0.5px; }
.brand-sub { font-size: 12px; color: #64748b; margin-top: 2px; }
.gen { font-size: 10px; color: #94a3b8; margin-top: 4px; }
.badge { padding: 8px 28px; border-radius: 8px; font-size: 22px; font-weight: 900; color: ${rc}; background: ${rbg}; border: 2px solid ${rc}; letter-spacing: 2px; }

.section { margin-bottom: 22px; }
.section-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #94a3b8; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; margin-bottom: 12px; }

.grid2 { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
.cell { padding: 10px 14px; border-bottom: 1px solid #f1f5f9; }
.cell:nth-child(odd) { border-right: 1px solid #f1f5f9; }
.cell:nth-last-child(1), .cell:nth-last-child(2) { border-bottom: none; }
.cl { font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 3px; }
.cv { font-size: 13px; font-weight: 600; color: #1e293b; }
.cv.mono { font-family: 'Courier New', monospace; font-size: 12px; word-break: break-all; }
.cv.blue { color: #2563eb; }

.result-box { display: flex; justify-content: space-between; align-items: center; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 20px; }
.rl { font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.07em; margin-bottom: 4px; }
.rv { font-size: 16px; font-weight: 700; color: #1e293b; }
.av { font-size: 32px; font-weight: 900; color: ${rc}; text-align: right; }

.notes { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; min-height: 52px; font-size: 12.5px; color: #475569; line-height: 1.65; white-space: pre-wrap; }
.footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; color: #94a3b8; font-size: 10px; }

@media print {
  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
</style>
</head>
<body>
<div class="header">
  <div>
    <div class="brand">QMS Pro</div>
    <div class="brand-sub">Laboratory Test Report</div>
    <div class="gen">Generated: ${now}</div>
  </div>
  <div class="badge">${isPass ? 'PASS' : 'FAIL'}</div>
</div>

<div class="section">
  <div class="section-title">Test Information</div>
  <div class="grid2">
    <div class="cell"><div class="cl">Test ID</div><div class="cv mono">${t.id}</div></div>
    <div class="cell"><div class="cl">Batch ID</div><div class="cv mono">${t.batch_id ?? '—'}</div></div>
    <div class="cell"><div class="cl">Product</div><div class="cv">${t.product ?? '—'}</div></div>
    <div class="cell"><div class="cl">Test Type</div><div class="cv">${t.test_type}</div></div>
    <div class="cell"><div class="cl">Method Standard</div><div class="cv blue">${spec?.method ?? '—'}</div></div>
    <div class="cell"><div class="cl">Instrument Used</div><div class="cv">${t.instrument_name ?? '—'}</div></div>
    <div class="cell"><div class="cl">Due Date</div><div class="cv">${t.due_date ?? '—'}</div></div>
    <div class="cell"><div class="cl">Tested At</div><div class="cv">${testedAt}</div></div>
  </div>
</div>

<div class="section">
  <div class="section-title">Result</div>
  <div class="result-box">
    <div>
      <div class="rl">Acceptance Range</div>
      <div class="rv">${specRange}</div>
    </div>
    <div style="text-align:right">
      <div class="rl">Actual Value</div>
      <div class="av">${actualDisp}</div>
    </div>
  </div>
</div>

<div class="section">
  <div class="section-title">Chain of Custody</div>
  <div class="notes">${t.chain_of_custody ?? 'No chain of custody notes recorded.'}</div>
</div>

<div class="section">
  <div class="section-title">Notes &amp; Observations</div>
  <div class="notes">${t.notes ?? 'No additional notes.'}</div>
</div>

<div class="footer">
  <span>QMS Pro — Laboratory Management System</span>
  <span>Report Ref: LAB-${t.id.slice(0, 8).toUpperCase()} &nbsp;|&nbsp; ${now}</span>
</div>

<script>
  window.onload = function () {
    setTimeout(function () { window.print(); }, 400);
  };
<\/script>
</body>
</html>`

  const win = window.open('', '_blank')
  if (win) { win.document.write(html); win.document.close() }
}

// ─────────────────────────────────────────────────────────────────
// LIFECYCLE
// ─────────────────────────────────────────────────────────────────
onMounted(() => {
  Promise.all([fetchAll(), fetchSpecs(), fetchEquipment()])
})
</script>

<style scoped>
.lab-label { @apply block text-[12.5px] font-medium text-slate-600 mb-1.5; }
</style>