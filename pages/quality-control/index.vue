<template>
  <div>
    <!-- Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Quality Control</h1>
        <p class="page-subtitle">Inspections, checklists, SPC trending, and batch release</p>
      </div>
      <button class="btn-primary" @click="openCreate">
        <svg class="w-4 h-4 mr-1.5 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Start Inspection
      </button>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-4 gap-4 mb-6">
      <div class="card text-center py-5">
        <div class="text-[28px] font-bold text-blue-600">{{ stats.today }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Inspections Today</div>
        <div class="text-[11.5px] text-slate-400 mt-0.5">{{ stats.active }} in progress</div>
      </div>
      <div class="card text-center py-5">
        <div class="text-[28px] font-bold" :class="parseFloat(stats.passRate) >= 90 ? 'text-emerald-600' : 'text-amber-500'">{{ stats.passRate }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Pass Rate Today</div>
        <div class="text-[11.5px] text-slate-400 mt-0.5">{{ stats.totalCompleted }} completed</div>
      </div>
      <div class="card text-center py-5">
        <div class="text-[28px] font-bold text-amber-500">{{ stats.pending }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Pending Release</div>
        <div class="text-[11.5px] text-slate-400 mt-0.5">awaiting e-signature</div>
      </div>
      <div class="card text-center py-5">
        <div class="text-[28px] font-bold" :class="stats.issues > 0 ? 'text-red-500' : 'text-emerald-600'">{{ stats.issues }}</div>
        <div class="text-[12.5px] text-slate-500 mt-1">Issues Found</div>
        <div class="text-[11.5px] mt-0.5" :class="stats.autoNCs > 0 ? 'text-red-500 font-medium' : 'text-slate-400'">
          {{ stats.autoNCs > 0 ? stats.autoNCs + ' NCs auto-created' : 'No NCs triggered' }}
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="flex gap-1 p-1 bg-slate-100 rounded-xl mb-5 w-fit">
      <button v-for="t in tabs" :key="t.value"
        class="px-4 py-2 rounded-lg text-[13px] font-medium transition-all"
        :class="tab === t.value ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
        @click="tab = t.value">
        {{ t.label }}
        <span v-if="t.badge" class="ml-1.5 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{{ t.badge }}</span>
      </button>
    </div>

    <!-- TAB: INSPECTIONS -->
    <div v-if="tab === 'inspections'">
      <!-- Active inspections -->
      <div v-if="active.length" class="mb-5 space-y-3">
        <h3 class="text-[13px] font-semibold text-slate-600 uppercase tracking-wide">In Progress</h3>
        <div v-for="insp in active" :key="insp.id"
          class="card border-l-4 border-l-amber-400 hover:border-amber-300 transition-colors cursor-pointer"
          @click="openInspection(insp)">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                <svg class="w-5 h-5 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <div>
                <div class="text-[14px] font-bold font-mono text-slate-800">{{ insp.id }}</div>
                <div class="text-[12px] text-slate-400">{{ insp.inspection_type }} · Batch {{ insp.batch_id ?? '—' }}</div>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <div class="text-right">
                <div class="text-[12px] text-slate-500">Progress</div>
                <div class="text-[13px] font-semibold text-slate-700">{{ insp.progress_done ?? 0 }}/{{ insp.progress_total ?? 0 }}</div>
              </div>
              <div class="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div class="h-full bg-amber-400 rounded-full transition-all"
                  :style="`width:${insp.progress_total ? Math.round((insp.progress_done/insp.progress_total)*100) : 0}%`"/>
              </div>
              <span class="text-[12px] bg-amber-100 text-amber-700 font-semibold px-2.5 py-1 rounded-full">In Progress</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Completed table -->
      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="card-title mb-0">Completed Inspections</h3>
          <div class="flex items-center gap-2">
            <select v-model="filterResult" class="qms-input text-[12.5px] py-1.5 w-36">
              <option value="">All Results</option>
              <option value="pass">Pass</option>
              <option value="fail">Fail</option>
              <option value="pending">Pending</option>
            </select>
            <button class="btn-outline text-[12.5px] py-1.5 px-3" @click="exportCSV">Export CSV</button>
          </div>
        </div>
        <div v-if="loading" class="py-10 text-center text-slate-400 text-[13px]">Loading inspections...</div>
        <div v-else class="overflow-x-auto">
          <table class="qms-table">
            <thead><tr>
              <th>Inspection ID</th><th>Batch</th><th>Type</th><th>Inspector</th>
              <th>Checkpoints</th><th>Issues</th><th>Result</th><th>Released</th><th>Actions</th>
            </tr></thead>
            <tbody>
              <tr v-for="insp in filteredCompleted" :key="insp.id">
                <td class="font-mono text-[12.5px] font-semibold">{{ insp.id }}</td>
                <td class="font-mono text-[12.5px]">{{ insp.batch_id ?? '—' }}</td>
                <td class="text-[12.5px]">{{ insp.inspection_type ?? '—' }}</td>
                <!-- FIX: show resolved inspector name -->
                <td class="text-[12.5px]">{{ inspectorName(insp.inspector_id) }}</td>
                <td>
                  <div class="flex items-center gap-1.5">
                    <div class="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div class="h-full bg-blue-500 rounded-full"
                        :style="`width:${insp.progress_total ? Math.round((insp.progress_done/insp.progress_total)*100) : 100}%`"/>
                    </div>
                    <span class="text-[11px] text-slate-500">{{ insp.progress_done ?? 0 }}/{{ insp.progress_total ?? 0 }}</span>
                  </div>
                </td>
                <td>
                  <span :class="(insp.issues_count ?? 0) > 0 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'"
                    class="rounded-full w-6 h-6 inline-flex items-center justify-center font-bold text-[12px]">
                    {{ insp.issues_count ?? 0 }}
                  </span>
                </td>
                <td>
                  <span v-if="insp.result === 'pass'" class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-emerald-100 text-emerald-700">✓ Pass</span>
                  <span v-else-if="insp.result === 'fail'" class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-red-100 text-red-700">✗ Fail</span>
                  <span v-else class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-slate-100 text-slate-500">Pending</span>
                </td>
                <td>
                  <span v-if="insp.released_at" class="text-[11.5px] text-emerald-600 font-medium">✓ Released</span>
                  <span v-else class="text-[11.5px] text-slate-400">—</span>
                </td>
                <td>
                  <div class="flex items-center gap-2">
                    <button class="text-blue-600 text-[12.5px] hover:underline font-medium" @click="openInspection(insp)">View</button>
                    <button v-if="insp.result === 'pass' && !insp.released_at"
                      class="text-emerald-600 text-[12.5px] hover:underline font-medium" @click="openRelease(insp)">Release</button>
                    <button class="text-slate-400 text-[12.5px] hover:underline" @click="openCOA(insp)">COA</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!filteredCompleted.length">
                <td colspan="9" class="text-center text-slate-400 py-8 text-[13px]">No completed inspections</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB: SPC CHARTS -->
    <div v-else-if="tab === 'spc'">
      <div class="card mb-5">
        <div class="flex items-center justify-between mb-4">
          <h3 class="card-title mb-0">SPC Control Chart</h3>
          <select v-model="spcParam" class="qms-input text-[12.5px] py-1.5 w-44" @change="loadSPCData">
            <option value="pH">pH Level</option>
            <option value="Temperature">Temperature</option>
          </select>
        </div>
        <div v-if="spcAlerts.length" class="mb-4 flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <svg class="w-5 h-5 text-red-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <span class="text-[13px] text-red-700 font-medium">{{ spcAlerts.length }} out-of-spec measurement{{ spcAlerts.length > 1 ? 's' : '' }} detected — batches: {{ spcAlerts.map((a:any) => a.batch_id).join(', ') }}</span>
        </div>
        <div class="relative h-64">
          <canvas ref="spcCanvas" />
        </div>
        <div class="flex items-center gap-6 mt-3 text-[12px] text-slate-500">
          <span class="flex items-center gap-1.5"><span class="w-3 h-0.5 bg-blue-500 inline-block"/><span>Measured Value</span></span>
          <span class="flex items-center gap-1.5"><span class="w-3 h-0.5 bg-red-400 inline-block"/><span>USL/LSL</span></span>
          <span class="flex items-center gap-1.5"><span class="w-3 h-0.5 bg-amber-400 inline-block"/><span>UCL/LCL</span></span>
        </div>
      </div>
      <div class="card">
        <h3 class="card-title">Recent Measurements — {{ spcParam }}</h3>
        <div class="overflow-x-auto">
          <table class="qms-table">
            <thead><tr><th>Batch</th><th>Value</th><th>Unit</th><th>LSL</th><th>USL</th><th>In Spec</th><th>Date</th></tr></thead>
            <tbody>
              <tr v-for="m in spcData" :key="m.id">
                <td class="font-mono text-[12.5px]">{{ m.batch_id }}</td>
                <td class="font-semibold text-[13px]" :class="isInSpec(m) ? 'text-slate-800' : 'text-red-600'">{{ m.value }}</td>
                <td class="text-[12.5px] text-slate-500">{{ m.unit }}</td>
                <td class="text-[12.5px]">{{ m.lsl }}</td>
                <td class="text-[12.5px]">{{ m.usl }}</td>
                <td>
                  <span v-if="isInSpec(m)" class="text-[11.5px] bg-emerald-100 text-emerald-700 font-semibold px-2 py-0.5 rounded-full">In Spec</span>
                  <span v-else class="text-[11.5px] bg-red-100 text-red-700 font-semibold px-2 py-0.5 rounded-full">Out of Spec</span>
                </td>
                <td class="text-[12px] text-slate-400">{{ m.recorded_at?.split('T')[0] }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB: PENDING RELEASE -->
    <div v-else-if="tab === 'release'">
      <div class="card">
        <h3 class="card-title">Batch Release Queue</h3>
        <p class="text-[13px] text-slate-500 mb-4">Passed inspections awaiting QM sign-off before product release.</p>
        <div v-if="!pendingRelease.length" class="py-10 text-center text-slate-400 text-[13px]">
          <svg class="w-8 h-8 mx-auto mb-2 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          No batches pending release
        </div>
        <div v-else class="space-y-3">
          <div v-for="insp in pendingRelease" :key="insp.id"
            class="flex items-center justify-between p-4 border border-slate-200 rounded-xl hover:border-emerald-200 transition-colors">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                <svg class="w-5 h-5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
              </div>
              <div>
                <div class="text-[14px] font-bold font-mono">{{ insp.id }}</div>
                <div class="text-[12px] text-slate-400">Batch {{ insp.batch_id ?? '—' }} · {{ insp.inspection_type }} · {{ insp.completed_at?.split('T')[0] }}</div>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-[11.5px] bg-emerald-100 text-emerald-700 font-semibold px-2.5 py-1 rounded-full">✓ Passed</span>
              <button class="btn-primary text-[12.5px] py-1.5 px-4" @click="openRelease(insp)">Sign & Release →</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL: START INSPECTION -->
    <QmsModal v-model="showCreate" title="Start New Inspection" :max-width="500">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Inspection ID</label>
            <input v-model="form.id" class="qms-input font-mono" placeholder="Auto-generated" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Batch ID</label>
            <input v-model="form.batch_id" class="qms-input" placeholder="e.g. B-005" />
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Inspection Type *</label>
          <select v-model="form.inspection_type" class="qms-input">
            <option>In-Process</option>
            <option>Finished Product</option>
            <option>Raw Material Receipt</option>
            <option>Equipment Cleanliness</option>
            <option>Sanitation</option>
          </select>
        </div>
        <!-- Inspector dropdown from profiles -->
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Inspector *</label>
          <select v-model="form.inspector_id" class="qms-input">
            <option value="">Select inspector</option>
            <option v-for="p in profiles" :key="p.id" :value="p.id">{{ p.full_name }}</option>
          </select>
        </div>
        <div class="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-[12.5px] text-blue-700">
          <span v-if="previewTemplates.length">
            {{ previewTemplates.length }} checklist items will be auto-generated for <strong>{{ form.inspection_type }}</strong>.
          </span>
          <span v-else class="text-amber-600">
            No template found for this type — you can add items manually after creating.
          </span>
        </div>
        <div v-if="createError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ createError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreate = false">Cancel</button>
        <button class="btn-primary" :disabled="creating" @click="handleCreate">
          {{ creating ? 'Creating...' : 'Start Inspection →' }}
        </button>
      </template>
    </QmsModal>

    <!-- MODAL: INSPECTION DETAIL -->
    <QmsModal v-if="selected" v-model="showView" :title="`Inspection ${selected.id}`" :max-width="680">
      <div class="space-y-4">
        <div class="grid grid-cols-3 gap-3">
          <div class="bg-slate-50 rounded-xl px-3 py-2.5">
            <div class="text-[11px] text-slate-400 uppercase tracking-wide">Batch</div>
            <div class="text-[13px] font-mono font-semibold text-slate-700 mt-0.5">{{ selected.batch_id ?? '—' }}</div>
          </div>
          <div class="bg-slate-50 rounded-xl px-3 py-2.5">
            <div class="text-[11px] text-slate-400 uppercase tracking-wide">Type</div>
            <div class="text-[13px] font-semibold text-slate-700 mt-0.5">{{ selected.inspection_type }}</div>
          </div>
          <div class="bg-slate-50 rounded-xl px-3 py-2.5">
            <div class="text-[11px] text-slate-400 uppercase tracking-wide">Inspector</div>
            <!-- FIX: resolve UUID to name -->
            <div class="text-[13px] font-semibold text-slate-700 mt-0.5">{{ inspectorName(selected.inspector_id) }}</div>
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-2">
            <h4 class="text-[13px] font-semibold text-slate-700">Inspection Checklist</h4>
            <div class="text-[12px] text-slate-400">
              {{ checkpoints.filter((c:any) => c.result && c.result !== 'pending').length }}/{{ checkpoints.length }} completed
              <span v-if="checkpoints.filter((c:any) => c.result === 'fail').length" class="ml-2 text-red-600 font-semibold">
                {{ checkpoints.filter((c:any) => c.result === 'fail').length }} failed
              </span>
            </div>
          </div>

          <div v-if="outOfSpecCheckpoints.length" class="mb-3 flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <svg class="w-4 h-4 text-red-500 mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <div>
              <p class="text-[12.5px] font-semibold text-red-700">Out-of-spec checkpoints detected</p>
              <p class="text-[12px] text-red-600 mt-0.5">Saving will auto-create a Non-Conformance report for: {{ outOfSpecCheckpoints.map((c:any) => c.name).join(', ') }}</p>
            </div>
          </div>

          <div v-if="loadingCheckpoints" class="py-8 text-center text-slate-400 text-[13px]">Loading checklist...</div>

          <div v-else-if="checkpoints.length === 0" class="py-6 text-center">
            <p class="text-slate-400 text-[13px] mb-3">No checklist items found.</p>
            <button class="btn-primary text-[13px]" @click="generateCheckpointsManually">
              ⟳ Generate from template
            </button>
          </div>

          <div v-else class="space-y-2 max-h-72 overflow-y-auto pr-1">
            <div v-for="cp in checkpoints" :key="cp.id"
              class="border rounded-xl p-3 transition-colors"
              :class="{
                'border-emerald-200 bg-emerald-50/40': cp.result === 'pass',
                'border-red-200 bg-red-50/40':         cp.result === 'fail',
                'border-slate-100 bg-slate-50/40':     cp.result === 'na',
                'border-slate-200':                    !cp.result || cp.result === 'pending',
              }">
              <div class="flex items-start justify-between gap-3">
                <div class="flex-1">
                  <p class="text-[13px] font-medium text-slate-700">{{ cp.name }}</p>
                  <input v-model="cp.value_entered" class="qms-input mt-1.5 text-[12px] py-1"
                    placeholder="Enter measurement (optional)" @change="saveCpDebounced(cp)" />
                  <input v-model="cp.notes" class="qms-input mt-1 text-[12px] py-1"
                    placeholder="Notes..." @change="saveCpDebounced(cp)" />
                </div>
                <div class="flex flex-col gap-1 shrink-0">
                  <button class="w-14 py-1 rounded-lg text-[11.5px] font-bold transition-all"
                    :class="cp.result === 'pass' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-emerald-100'"
                    @click="setCheckpointResult(cp, 'pass')">PASS</button>
                  <button class="w-14 py-1 rounded-lg text-[11.5px] font-bold transition-all"
                    :class="cp.result === 'fail' ? 'bg-red-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-red-100'"
                    @click="setCheckpointResult(cp, 'fail')">FAIL</button>
                  <button class="w-14 py-1 rounded-lg text-[11.5px] font-bold transition-all"
                    :class="cp.result === 'na' ? 'bg-slate-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'"
                    @click="setCheckpointResult(cp, 'na')">N/A</button>
                </div>
              </div>
              <div class="mt-2 flex items-center gap-2">
                <label class="flex items-center gap-1.5 text-[11.5px] text-blue-600 cursor-pointer hover:underline">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                  {{ cp.photo_path ? 'Change Photo' : 'Add Photo' }}
                  <input type="file" accept="image/*" class="hidden" @change="(e) => uploadPhoto(e, cp)" />
                </label>
                <span v-if="cp.photo_path" class="text-[11px] text-emerald-600">✓ Photo attached</span>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Overall Result</label>
            <select v-model="editForm.result" class="qms-input">
              <option value="">— Not set —</option>
              <option value="pass">Pass</option>
              <option value="fail">Fail</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Status</label>
            <select v-model="editForm.status" class="qms-input">
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Notes</label>
          <textarea v-model="editForm.notes" class="qms-input resize-none" rows="2" />
        </div>
        <div v-if="editError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ editError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showView = false">Close</button>
        <button class="btn-primary" :disabled="saving" @click="handleSave">
          {{ saving ? 'Saving...' : 'Save Inspection' }}
        </button>
      </template>
    </QmsModal>

    <!-- MODAL: BATCH RELEASE -->
    <QmsModal v-if="releaseInsp" v-model="showRelease" title="Batch Release — Electronic Signature" :max-width="500">
      <div class="space-y-4">
        <div class="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
          <p class="text-[13px] font-semibold text-emerald-800">Releasing Batch {{ releaseInsp.batch_id ?? releaseInsp.id }}</p>
          <p class="text-[12px] text-emerald-600 mt-0.5">Inspection {{ releaseInsp.id }} · {{ releaseInsp.inspection_type }}</p>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Release Notes</label>
          <textarea v-model="releaseForm.note" class="qms-input resize-none" rows="3" placeholder="Enter any release conditions or comments..." />
        </div>
        <div class="border border-slate-200 rounded-xl p-4 bg-slate-50">
          <p class="text-[12.5px] font-semibold text-slate-700 mb-3">Electronic Signature</p>
          <p class="text-[12px] text-slate-500 mb-3">By typing your full name below, you are electronically signing this batch release in accordance with GMP requirements.</p>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Full Name (as signature) *</label>
            <input v-model="releaseForm.signature" class="qms-input" placeholder="Type your full name to sign" />
          </div>
        </div>
        <div v-if="releaseError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ releaseError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showRelease = false">Cancel</button>
        <button class="btn-primary" :disabled="releasing || !releaseForm.signature.trim()" @click="handleRelease">
          {{ releasing ? 'Releasing...' : '✓ Sign & Release Batch' }}
        </button>
      </template>
    </QmsModal>

    <!-- MODAL: COA -->
    <QmsModal v-if="coaInsp" v-model="showCOA" title="Certificate of Analysis" :max-width="640">
      <div class="space-y-0">
        <div ref="coaRef" class="bg-white border border-slate-200 rounded-xl p-6 text-[12.5px] font-sans">
          <div class="flex items-start justify-between mb-5 pb-4 border-b border-slate-200">
            <div>
              <div class="text-[20px] font-bold text-[#1e2a4a]">QMS Pro</div>
              <div class="text-[12px] text-slate-400 mt-0.5">Quality Management System</div>
            </div>
            <div class="text-right">
              <div class="text-[16px] font-bold text-slate-700">CERTIFICATE OF ANALYSIS</div>
              <div class="text-[11.5px] text-slate-400 mt-0.5">Doc No: COA-{{ coaInsp.id }}</div>
              <div class="text-[11.5px] text-slate-400">Issue Date: {{ new Date().toLocaleDateString() }}</div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Product / Batch Information</div>
              <table><tbody>
                <tr><td class="text-slate-500 py-0.5 w-32">Batch ID</td><td class="font-semibold font-mono">{{ coaInsp.batch_id ?? '—' }}</td></tr>
                <tr><td class="text-slate-500 py-0.5">Inspection ID</td><td class="font-semibold font-mono">{{ coaInsp.id }}</td></tr>
                <tr><td class="text-slate-500 py-0.5">Inspection Type</td><td class="font-semibold">{{ coaInsp.inspection_type }}</td></tr>
                <tr><td class="text-slate-500 py-0.5">Completion Date</td><td class="font-semibold">{{ coaInsp.completed_at?.split('T')[0] ?? '—' }}</td></tr>
              </tbody></table>
            </div>
            <div>
              <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Release Information</div>
              <table><tbody>
                <tr><td class="text-slate-500 py-0.5 w-32">Overall Result</td>
                  <td><span :class="coaInsp.result === 'pass' ? 'text-emerald-600' : 'text-red-600'" class="font-bold uppercase">{{ coaInsp.result ?? 'Pending' }}</span></td></tr>
                <tr><td class="text-slate-500 py-0.5">Released By</td><td class="font-semibold">{{ coaInsp.signature_name ?? '—' }}</td></tr>
                <tr><td class="text-slate-500 py-0.5">Release Date</td><td class="font-semibold">{{ coaInsp.released_at?.split('T')[0] ?? '—' }}</td></tr>
                <tr><td class="text-slate-500 py-0.5">Inspector</td><td class="font-semibold">{{ inspectorName(coaInsp.inspector_id) }}</td></tr>
              </tbody></table>
            </div>
          </div>
          <div class="mb-4">
            <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-2 font-semibold">Inspection Results</div>
            <table class="w-full text-[12px] border border-slate-200 rounded-lg overflow-hidden">
              <thead><tr class="bg-slate-50">
                <th class="text-left px-3 py-2 text-slate-600 font-semibold">Checkpoint</th>
                <th class="text-center px-3 py-2 text-slate-600 font-semibold w-20">Result</th>
                <th class="text-left px-3 py-2 text-slate-600 font-semibold">Measurement</th>
                <th class="text-left px-3 py-2 text-slate-600 font-semibold">Notes</th>
              </tr></thead>
              <tbody>
                <tr v-for="cp in coaCheckpoints" :key="cp.id" class="border-t border-slate-100">
                  <td class="px-3 py-2">{{ cp.name }}</td>
                  <td class="px-3 py-2 text-center">
                    <span :class="cp.result === 'pass' ? 'text-emerald-600 font-bold' : cp.result === 'fail' ? 'text-red-600 font-bold' : 'text-slate-400'">
                      {{ cp.result?.toUpperCase() ?? '—' }}
                    </span>
                  </td>
                  <td class="px-3 py-2 font-mono text-[11.5px]">{{ cp.value_entered ?? '—' }}</td>
                  <td class="px-3 py-2 text-slate-500">{{ cp.notes ?? '—' }}</td>
                </tr>
                <tr v-if="!coaCheckpoints.length">
                  <td colspan="4" class="px-3 py-3 text-center text-slate-400">No checkpoint data</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="border-t border-slate-200 pt-4 grid grid-cols-2 gap-8">
            <div>
              <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-3">Released By (Electronic Signature)</div>
              <div class="border-b border-slate-300 pb-1 mb-1 text-[14px] font-semibold text-slate-700 italic min-h-[28px]">{{ coaInsp.signature_name ?? '' }}</div>
              <div class="text-[10.5px] text-slate-400">Name / Date: {{ coaInsp.released_at?.split('T')[0] ?? '—' }}</div>
            </div>
            <div>
              <div class="text-[10.5px] text-slate-400 uppercase tracking-wide mb-3">QA Approval</div>
              <div class="border-b border-slate-300 pb-1 mb-1 min-h-[28px]" />
              <div class="text-[10.5px] text-slate-400">Name / Date</div>
            </div>
          </div>
          <div class="mt-4 text-[10px] text-slate-300 text-center">Generated by QMS Pro · Confidential · For Internal Use Only</div>
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCOA = false">Close</button>
        <button class="btn-primary" @click="printCOA">
          <svg class="w-4 h-4 mr-1.5 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
          Print / Save PDF
        </button>
      </template>
    </QmsModal>
  </div>
</template>

<script setup lang="ts">
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)

useHead({ title: 'Quality Control — QMS Pro' })
const supabase = useSupabaseClient() as any

// ─── STATE ────────────────────────────────────────────────────────────────────
const loading      = ref(false)
const inspections  = ref<any[]>([])
const templates    = ref<any[]>([])
const profiles     = ref<any[]>([])   // FIX: load profiles for inspector dropdown + name lookup
const tab          = ref('inspections')
const filterResult = ref('')

const showCreate  = ref(false)
const creating    = ref(false)
const createError = ref('')
const form = reactive({ id: '', batch_id: '', inspection_type: 'In-Process', inspector_id: '' })

const showView           = ref(false)
const selected           = ref<any>(null)
const checkpoints        = ref<any[]>([])
const loadingCheckpoints = ref(false)
const saving             = ref(false)
const editError          = ref('')
const editForm           = reactive({ status: 'in_progress', result: '', notes: '' })

const showRelease  = ref(false)
const releaseInsp  = ref<any>(null)
const releasing    = ref(false)
const releaseError = ref('')
const releaseForm  = reactive({ signature: '', note: '' })

const showCOA        = ref(false)
const coaInsp        = ref<any>(null)
const coaCheckpoints = ref<any[]>([])
const coaRef         = ref<HTMLElement | null>(null)

const spcParam  = ref('pH')
const spcData   = ref<any[]>([])
const spcAlerts = ref<any[]>([])
const spcCanvas = ref<HTMLCanvasElement | null>(null)
let   spcChart: Chart | null = null

// ─── FIX: resolve inspector UUID → name ──────────────────────────────────────
function inspectorName(id: string | null | undefined): string {
  if (!id) return '—'
  // If it looks like a UUID, look it up; otherwise it's already a plain name
  if (id.includes('-') && id.length > 30) {
    return profiles.value.find((p: any) => p.id === id)?.full_name ?? id
  }
  return id
}

// ─── COMPUTED ─────────────────────────────────────────────────────────────────
const active    = computed(() => inspections.value.filter((i: any) => i.status === 'in_progress'))
const completed = computed(() => inspections.value.filter((i: any) => i.status === 'completed'))

const filteredCompleted = computed(() => {
  if (!filterResult.value) return completed.value
  if (filterResult.value === 'pending') return completed.value.filter((i: any) => !i.result)
  return completed.value.filter((i: any) => i.result === filterResult.value)
})

const pendingRelease = computed(() =>
  completed.value.filter((i: any) => i.result === 'pass' && !i.released_at)
)

const outOfSpecCheckpoints = computed(() =>
  checkpoints.value.filter((c: any) => c.result === 'fail')
)

const previewTemplates = computed(() =>
  templates.value.filter((t: any) => t.inspection_type === form.inspection_type)
)

const stats = computed(() => {
  const today     = new Date().toISOString().split('T')[0]
  const todayList = inspections.value.filter((i: any) => i.created_at?.startsWith(today))
  const done      = todayList.filter((i: any) => i.status === 'completed')
  const passed    = done.filter((i: any) => i.result === 'pass')
  const totalIssues = inspections.value.reduce((s: number, i: any) => s + (i.issues_count ?? 0), 0)
  return {
    today:          todayList.length,
    passRate:       done.length ? `${Math.round((passed.length / done.length) * 100)}%` : '—',
    active:         active.value.length,
    pending:        pendingRelease.value.length,
    issues:         totalIssues,
    autoNCs:        0,
    totalCompleted: done.length,
  }
})

const tabs = computed(() => [
  { label: 'Inspections',     value: 'inspections', badge: active.value.length || null },
  { label: 'SPC Charts',      value: 'spc',         badge: spcAlerts.value.length || null },
  { label: 'Pending Release', value: 'release',     badge: pendingRelease.value.length || null },
])

// ─── FETCH ────────────────────────────────────────────────────────────────────
async function fetchProfiles() {
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('status', 'active')
    .order('full_name')
  profiles.value = (data ?? []) as any[]
}

async function fetchInspections() {
  loading.value = true
  const { data } = await supabase
    .from('inspections')
    .select('*')
    .order('created_at', { ascending: false })
  inspections.value = (data ?? []) as any[]
  loading.value = false
}

async function fetchTemplates() {
  const { data } = await supabase
    .from('qc_checklist_templates')
    .select('*')
    .eq('active', true)
    .order('sort_order')
  templates.value = (data ?? []) as any[]
}

// ─── CHECKPOINTS ──────────────────────────────────────────────────────────────
async function loadCheckpoints(inspectionId: string) {
  loadingCheckpoints.value = true
  checkpoints.value = []
  try {
    const { data, error } = await supabase
      .from('qc_checkpoints')
      .select('*')
      .eq('inspection_id', inspectionId)
      .order('sort_order')
    if (error) throw error

    let cps = (data ?? []) as any[]

    if (cps.length === 0) {
      const insp = inspections.value.find((i: any) => i.id === inspectionId)
      const tmplItems = templates.value.filter((t: any) => t.inspection_type === insp?.inspection_type)
      if (tmplItems.length) {
        const cpRows = tmplItems.map((t: any) => ({
          inspection_id: inspectionId,
          template_id:   t.id,
          name:          t.name,
          sort_order:    t.sort_order,
          result:        'pending',
        }))
        const { error: insErr } = await supabase.from('qc_checkpoints').insert(cpRows)
        if (!insErr) {
          await supabase.from('inspections')
            .update({ progress_total: tmplItems.length, progress_done: 0 })
            .eq('id', inspectionId)
          const { data: fresh } = await supabase
            .from('qc_checkpoints').select('*')
            .eq('inspection_id', inspectionId).order('sort_order')
          cps = (fresh ?? []) as any[]
          await fetchInspections()
          selected.value = inspections.value.find((i: any) => i.id === inspectionId) || selected.value
        }
      }
    }
    checkpoints.value = cps
  } finally {
    loadingCheckpoints.value = false
  }
}

async function generateCheckpointsManually() {
  if (!selected.value) return
  loadingCheckpoints.value = true
  try {
    const tmplItems = templates.value.filter((t: any) => t.inspection_type === selected.value.inspection_type)
    if (!tmplItems.length) { editError.value = 'No template found for type: ' + selected.value.inspection_type; return }
    const cpRows = tmplItems.map((t: any) => ({
      inspection_id: selected.value.id, template_id: t.id,
      name: t.name, sort_order: t.sort_order, result: 'pending',
    }))
    await supabase.from('qc_checkpoints').insert(cpRows)
    await supabase.from('inspections').update({ progress_total: tmplItems.length, progress_done: 0 }).eq('id', selected.value.id)
    await loadCheckpoints(selected.value.id)
  } finally {
    loadingCheckpoints.value = false
  }
}

// ─── SPC ──────────────────────────────────────────────────────────────────────
async function loadSPCData() {
  const { data } = await supabase
    .from('qc_measurements').select('*')
    .eq('parameter', spcParam.value)
    .order('recorded_at', { ascending: true }).limit(30)
  spcData.value   = (data ?? []) as any[]
  spcAlerts.value = spcData.value.filter((m: any) => !isInSpec(m))
  await nextTick()
  renderSPCChart()
}

function isInSpec(m: any) {
  return (!m.lsl || m.value >= m.lsl) && (!m.usl || m.value <= m.usl)
}

function renderSPCChart() {
  if (!spcCanvas.value || !spcData.value.length) return
  if (spcChart) { spcChart.destroy(); spcChart = null }
  const labels = spcData.value.map((m: any) => m.batch_id)
  const values = spcData.value.map((m: any) => m.value)
  const usl = spcData.value[0]?.usl, lsl = spcData.value[0]?.lsl
  const ucl = spcData.value[0]?.ucl, lcl = spcData.value[0]?.lcl
  const unit = spcData.value[0]?.unit ?? ''
  const pointColors = values.map((_: number, i: number) => isInSpec(spcData.value[i]) ? '#3b82f6' : '#ef4444')
  spcChart = new Chart(spcCanvas.value, {
    type: 'line',
    data: { labels, datasets: [
      { label: `${spcParam.value} (${unit})`, data: values, borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.08)', pointBackgroundColor: pointColors, pointBorderColor: pointColors, pointRadius: 5, tension: 0.3, fill: true, borderWidth: 2 } as any,
      ...(usl != null ? [{ label: `USL (${usl})`, data: Array(labels.length).fill(usl), borderColor: '#f87171', borderDash: [5,4], borderWidth: 1.5, pointRadius: 0, tension: 0 }] : []),
      ...(lsl != null ? [{ label: `LSL (${lsl})`, data: Array(labels.length).fill(lsl), borderColor: '#f87171', borderDash: [5,4], borderWidth: 1.5, pointRadius: 0, tension: 0 }] : []),
      ...(ucl != null ? [{ label: `UCL (${ucl})`, data: Array(labels.length).fill(ucl), borderColor: '#fbbf24', borderDash: [3,3], borderWidth: 1.5, pointRadius: 0, tension: 0 }] : []),
      ...(lcl != null ? [{ label: `LCL (${lcl})`, data: Array(labels.length).fill(lcl), borderColor: '#fbbf24', borderDash: [3,3], borderWidth: 1.5, pointRadius: 0, tension: 0 }] : []),
    ]},
    options: { responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { font: { size: 11 }, boxWidth: 14 } } },
      scales: { x: { ticks: { font: { size: 10 }, maxRotation: 45 }, grid: { color: '#f1f5f9' } }, y: { ticks: { font: { size: 11 } }, grid: { color: '#f1f5f9' } } },
    },
  })
}

// ─── CREATE ───────────────────────────────────────────────────────────────────
function openCreate() {
  const rand = String(Math.floor(Math.random() * 900) + 100)
  form.id = `INSP-${new Date().getFullYear()}-${rand}`
  form.batch_id = ''; form.inspection_type = 'In-Process'; form.inspector_id = ''
  createError.value = ''; showCreate.value = true
}

async function handleCreate() {
  if (!form.id) return
  if (!form.inspector_id) { createError.value = 'Please select an inspector.'; return }
  creating.value = true; createError.value = ''
  try {
    const tmpl = templates.value.filter((t: any) => t.inspection_type === form.inspection_type)
    const { error: insertErr } = await supabase.from('inspections').insert({
      id: form.id, batch_id: form.batch_id || null,
      inspection_type: form.inspection_type,
      inspector_id: form.inspector_id,   // stores UUID — resolved to name on display
      status: 'in_progress',
      progress_total: tmpl.length, progress_done: 0, issues_count: 0,
    })
    if (insertErr) throw insertErr
    if (tmpl.length) {
      const cpRows = tmpl.map((t: any) => ({ inspection_id: form.id, template_id: t.id, name: t.name, sort_order: t.sort_order, result: 'pending' }))
      const { error: cpErr } = await supabase.from('qc_checkpoints').insert(cpRows)
      if (cpErr) throw cpErr
    }
    await fetchInspections()
    showCreate.value = false
    await nextTick()
    const newInsp = inspections.value.find((i: any) => i.id === form.id)
    if (newInsp) openInspection(newInsp)
  } catch (e: any) {
    createError.value = e.message
  } finally {
    creating.value = false
  }
}

// ─── OPEN / VIEW ──────────────────────────────────────────────────────────────
async function openInspection(insp: any) {
  selected.value  = insp
  editForm.status = insp.status
  editForm.result = insp.result ?? ''
  editForm.notes  = insp.notes  ?? ''
  editError.value = ''
  showView.value  = true
  await loadCheckpoints(insp.id)
}

// ─── CHECKPOINT ACTIONS ───────────────────────────────────────────────────────
async function setCheckpointResult(cp: any, result: 'pass' | 'fail' | 'na') {
  const newResult = cp.result === result ? 'pending' : result
  cp.result = newResult
  await supabase.from('qc_checkpoints').update({ result: newResult }).eq('id', cp.id)
  const done = checkpoints.value.filter((c: any) => c.result && c.result !== 'pending').length
  await supabase.from('inspections').update({ progress_done: done }).eq('id', selected.value.id)
  selected.value = { ...selected.value, progress_done: done }
}

let cpDebounceTimer: ReturnType<typeof setTimeout> | null = null
function saveCpDebounced(cp: any) {
  if (cpDebounceTimer) clearTimeout(cpDebounceTimer)
  cpDebounceTimer = setTimeout(async () => {
    await supabase.from('qc_checkpoints').update({ value_entered: cp.value_entered || null, notes: cp.notes || null }).eq('id', cp.id)
  }, 600)
}

async function uploadPhoto(event: Event, cp: any) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const path = `checkpoints/${cp.id}/${Date.now()}_${file.name}`
  const { error } = await supabase.storage.from('qc-evidence').upload(path, file, { upsert: true })
  if (!error) { cp.photo_path = path; await supabase.from('qc_checkpoints').update({ photo_path: path }).eq('id', cp.id) }
}

// ─── SAVE ─────────────────────────────────────────────────────────────────────
async function handleSave() {
  saving.value = true; editError.value = ''
  try {
    const failedCps = checkpoints.value.filter((c: any) => c.result === 'fail')
    const doneCps   = checkpoints.value.filter((c: any) => c.result && c.result !== 'pending')
    const updates: Record<string, any> = {
      status: editForm.status, result: editForm.result || null, notes: editForm.notes || null,
      issues_count: failedCps.length, issues_found: failedCps.length, progress_done: doneCps.length,
    }
    if (editForm.status === 'completed') updates.completed_at = new Date().toISOString()
    const { error } = await supabase.from('inspections').update(updates).eq('id', selected.value.id)
    if (error) throw error
    for (const cp of failedCps) {
      const ncId = `NC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`
      await supabase.from('non_conformances').insert({
        id: ncId, category: 'QC Checkpoint Failure', severity: 'medium',
        description: `Auto-generated: Checkpoint "${cp.name}" FAILED on inspection ${selected.value.id}. Batch: ${selected.value.batch_id ?? 'N/A'}. ${cp.notes ? 'Notes: ' + cp.notes : ''}`,
        status: 'open', date_reported: new Date().toISOString().split('T')[0],
      })
    }
    await fetchInspections()
    showView.value = false
  } catch (e: any) {
    editError.value = e.message
  } finally {
    saving.value = false
  }
}

// ─── RELEASE ──────────────────────────────────────────────────────────────────
function openRelease(insp: any) {
  releaseInsp.value = insp; releaseForm.signature = ''; releaseForm.note = ''
  releaseError.value = ''; showRelease.value = true
}

async function handleRelease() {
  if (!releaseForm.signature.trim()) return
  releasing.value = true; releaseError.value = ''
  try {
    const { error } = await supabase.from('inspections').update({
      released_by: releaseForm.signature.trim(), released_at: new Date().toISOString(),
      release_note: releaseForm.note, signature_name: releaseForm.signature.trim(),
    }).eq('id', releaseInsp.value.id)
    if (error) throw error
    await fetchInspections()
    showRelease.value = false
  } catch (e: any) {
    releaseError.value = e.message
  } finally {
    releasing.value = false
  }
}

// ─── COA ──────────────────────────────────────────────────────────────────────
async function openCOA(insp: any) {
  coaInsp.value = insp
  const { data } = await supabase.from('qc_checkpoints').select('*').eq('inspection_id', insp.id).order('sort_order')
  coaCheckpoints.value = (data ?? []) as any[]
  showCOA.value = true
}

function printCOA() { window.print() }

// ─── EXPORT ───────────────────────────────────────────────────────────────────
function exportCSV() {
  const rows = [
    ['ID','Batch','Type','Inspector','Progress','Issues','Result','Released','Date'],
    ...completed.value.map((i: any) => [
      i.id, i.batch_id ?? '', i.inspection_type ?? '', inspectorName(i.inspector_id),
      `${i.progress_done ?? 0}/${i.progress_total ?? 0}`, i.issues_count ?? 0,
      i.result ?? '', i.released_at ? 'Yes' : 'No',
      i.completed_at?.split('T')[0] ?? i.created_at?.split('T')[0] ?? '',
    ])
  ]
  const csv  = rows.map(r => r.map(String).map(v => `"${v}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a'); a.href = url
  a.download = `qc-inspections-${new Date().toISOString().split('T')[0]}.csv`
  a.click(); URL.revokeObjectURL(url)
}

// ─── LIFECYCLE ────────────────────────────────────────────────────────────────
onMounted(async () => {
  await fetchProfiles()
  await fetchTemplates()
  await fetchInspections()
  await loadSPCData()
})

watch(tab, async (val) => {
  if (val === 'spc') await loadSPCData()
})
</script>