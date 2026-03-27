<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Equipment Management</h1>
        <p class="page-subtitle">Calibration, maintenance, CAPA, traceability and audit trail</p>
      </div>
      <div class="flex items-center gap-2">
        <button class="btn-outline text-[13px] py-1.5 px-3" @click="showAlertsPanel = true">
          <span v-if="allAlerts.length > 0" class="inline-flex items-center gap-1.5">
            <span class="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            {{ allAlerts.length }} Alert{{ allAlerts.length !== 1 ? 's' : '' }}
          </span>
          <span v-else>No Alerts</span>
        </button>
        <button v-if="can.addEquipment" class="btn-primary" @click="openCreate">
          <svg class="w-4 h-4 mr-1.5 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Equipment
        </button>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-7 gap-3 mb-6">
      <div class="card text-center py-4"><div class="text-[24px] font-bold text-blue-600">{{ stats.total }}</div><div class="text-[11.5px] text-slate-500 mt-0.5">Total</div></div>
      <div class="card text-center py-4"><div class="text-[24px] font-bold text-emerald-600">{{ stats.calibrated }}</div><div class="text-[11.5px] text-slate-500 mt-0.5">Calibrated</div></div>
      <div class="card text-center py-4 cursor-pointer hover:border-amber-200 transition-colors" @click="filterStatus = filterStatus === 'due_soon' ? '' : 'due_soon'" :class="filterStatus === 'due_soon' ? 'border-amber-300 bg-amber-50/30' : ''"><div class="text-[24px] font-bold text-amber-500">{{ stats.dueSoon }}</div><div class="text-[11.5px] text-slate-500 mt-0.5">Due Soon</div></div>
      <div class="card text-center py-4 cursor-pointer hover:border-red-200 transition-colors" @click="filterStatus = filterStatus === 'overdue' ? '' : 'overdue'" :class="filterStatus === 'overdue' ? 'border-red-300 bg-red-50/30' : ''"><div class="text-[24px] font-bold text-red-500">{{ stats.overdue }}</div><div class="text-[11.5px] text-slate-500 mt-0.5">Overdue</div></div>
      <div class="card text-center py-4 cursor-pointer hover:border-red-200 transition-colors" @click="filterCriticality = filterCriticality === 'high' ? '' : 'high'" :class="filterCriticality === 'high' ? 'border-red-300 bg-red-50/30' : ''"><div class="text-[24px] font-bold text-red-600">{{ stats.highRisk }}</div><div class="text-[11.5px] text-slate-500 mt-0.5">High Risk</div></div>
      <div class="card text-center py-4"><div class="text-[24px] font-bold text-amber-600">{{ stats.openMaint }}</div><div class="text-[11.5px] text-slate-500 mt-0.5">Open Maint.</div></div>
      <div class="card text-center py-4 cursor-pointer hover:border-red-200 transition-colors" :class="stats.openCapas > 0 ? 'border-red-200' : ''" @click="navigateTo('/capa')" :title="stats.openCapas > 0 ? 'View all open CAPAs' : 'No open CAPAs'">
        <div class="text-[24px] font-bold" :class="stats.openCapas > 0 ? 'text-blue-600' : 'text-slate-400'">{{ stats.openCapas }}</div>
        <div class="text-[11.5px] text-slate-500 mt-0.5">Linked CAPAs</div>
        <div v-if="stats.openCapas > 0" class="text-[10px] text-red-400 mt-0.5">click to view →</div>
      </div>
    </div>

    <!-- Critical alert banner -->
    <div v-if="criticalAlerts.length > 0" class="mb-5 flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
      <svg class="w-5 h-5 text-red-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/></svg>
      <span class="text-[13px] text-red-700 font-medium">{{ criticalAlerts.length }} critical issue(s) require immediate attention.
        <button class="underline ml-1" @click="showAlertsPanel = true">View alerts</button>
      </span>
    </div>

    <!-- Filters -->
    <div class="card mb-4">
      <div class="flex items-center gap-3 flex-wrap">
        <div class="relative flex-1 max-w-[220px]">
          <input v-model="search" class="qms-input pl-8 text-[12.5px]" placeholder="Search equipment..." />
          <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        </div>
        <select v-model="filterStatus" class="qms-input text-[12.5px] py-1.5 w-36">
          <option value="">All Status</option>
          <option value="overdue">Overdue</option>
          <option value="due_soon">Due Soon</option>
          <option value="calibrated">Calibrated</option>
          <option value="out_of_service">Out of Service</option>
        </select>
        <select v-model="filterCriticality" class="qms-input text-[12.5px] py-1.5 w-32">
          <option value="">All Risk</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select v-model="filterType" class="qms-input text-[12.5px] py-1.5 w-36">
          <option value="">All Types</option>
          <option value="Measurement">Measurement</option>
          <option value="Processing">Processing</option>
          <option value="Packaging">Packaging</option>
          <option value="Storage">Storage</option>
        </select>
        <button class="btn-outline text-[12.5px] py-1.5 px-3 ml-auto" @click="exportCSV">Export CSV</button>
      </div>
    </div>

    <!-- Equipment table -->
    <div class="card">
      <div v-if="loading" class="py-10 text-center text-slate-400">Loading equipment...</div>
      <div v-else class="overflow-x-auto">
        <table class="qms-table">
          <thead>
            <tr>
              <th>Equipment</th><th>Type</th><th>Location</th><th>Criticality</th>
              <th>Last Cal.</th><th>Next Cal.</th><th>Cal. Status</th><th>Maint.</th><th>CAPAs</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in filteredEquipment" :key="row.id"
              :class="row.criticality === 'high' && computeStatus(row) === 'overdue' ? 'bg-red-50/50' : ''">
              <td>
                <div class="flex items-center gap-2">
                  <div v-if="row.criticality === 'high'" class="w-1.5 h-8 rounded-full bg-red-400 shrink-0"></div>
                  <div>
                    <div class="font-semibold text-[13px]">{{ row.name }}</div>
                    <div class="text-[11px] text-slate-400 font-mono">{{ row.id }}</div>
                    <div v-if="row.manufacturer" class="text-[11px] text-slate-400">{{ row.manufacturer }}</div>
                  </div>
                </div>
              </td>
              <td><span class="bg-slate-100 text-slate-600 text-[11.5px] px-2 py-0.5 rounded">{{ row.type }}</span></td>
              <td class="text-[12.5px] text-slate-600">{{ row.location ?? '-' }}</td>
              <td><span class="px-2 py-0.5 rounded-full text-[11.5px] font-semibold capitalize" :class="getCriticalityColor(row.criticality ?? 'medium')">{{ row.criticality ?? 'medium' }}</span></td>
              <td class="text-[12.5px] text-slate-500">{{ row.last_calibration ?? '-' }}</td>
              <td><span class="text-[12.5px]" :class="computeStatus(row) === 'overdue' ? 'text-red-600 font-semibold' : computeStatus(row) === 'due_soon' ? 'text-amber-600 font-semibold' : 'text-slate-500'">{{ row.next_calibration ?? '-' }}</span></td>
              <td><span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold capitalize" :class="getStatusColor(computeStatus(row))">{{ computeStatus(row).replace('_', ' ') }}</span></td>
              <td>
                <button v-if="(row.open_maintenance_count ?? 0) > 0"
                  class="px-2 py-0.5 rounded-full text-[11.5px] bg-amber-100 text-amber-700 font-semibold hover:bg-amber-200 transition-colors cursor-pointer"
                  @click.stop="openViewOnTab(row, 'maintenance')">
                  {{ row.open_maintenance_count }}
                </button>
                <span v-else class="text-slate-400 text-[12px]">-</span>
              </td>
              <!-- Phase 2: CAPA badge - clickable opens equipment on CAPA tab -->
              <td>
                <button v-if="(row.open_capas ?? 0) > 0"
                  class="px-2 py-0.5 rounded-full text-[11.5px] bg-red-100 text-red-700 font-semibold hover:bg-red-200 transition-colors cursor-pointer flex items-center gap-1"
                  :title="`View ${row.open_capas} CAPA(s) for ${row.name}`"
                  @click.stop="viewEquipmentCapas(row)">
                  {{ row.open_capas }}
                  <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                </button>
                <span v-else class="text-slate-300 text-[12px]">-</span>
              </td>
              <td>
                <div class="flex items-center gap-2">
                  <button class="text-blue-600 text-[12.5px] hover:underline font-medium" @click="openView(row)">View</button>
                  <button v-if="computeStatus(row) === 'overdue' && can.recordCalibration" class="text-red-500 text-[12.5px] hover:underline font-medium" @click="quickCalibrate(row)">Calibrate</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filteredEquipment.length"><td colspan="10" class="text-center text-slate-400 py-8">No equipment found.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- MODAL: ALERTS -->
    <QmsModal v-model="showAlertsPanel" title="Equipment Alerts" :max-width="560">
      <div class="space-y-3">
        <div v-if="!allAlerts.length" class="py-8 text-center text-slate-400">No active alerts — all clear!</div>
        <div v-for="alert in allAlerts" :key="alert.id" class="flex items-start gap-3 p-3 rounded-xl border"
          :class="{ 'border-red-200 bg-red-50': alert.severity === 'critical', 'border-amber-200 bg-amber-50': alert.severity === 'warning', 'border-blue-200 bg-blue-50': alert.severity === 'info' }">
          <svg class="w-4 h-4 mt-0.5 shrink-0" :class="{ 'text-red-500': alert.severity === 'critical', 'text-amber-500': alert.severity === 'warning', 'text-blue-500': alert.severity === 'info' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/></svg>
          <div>
            <div class="text-[13px] font-semibold" :class="{ 'text-red-800': alert.severity === 'critical', 'text-amber-800': alert.severity === 'warning', 'text-blue-800': alert.severity === 'info' }">{{ alert.title }}</div>
            <div class="text-[12px] mt-0.5" :class="{ 'text-red-600': alert.severity === 'critical', 'text-amber-600': alert.severity === 'warning', 'text-blue-600': alert.severity === 'info' }">{{ alert.message }}</div>
          </div>
        </div>
      </div>
      <template #footer><button class="btn-outline" @click="showAlertsPanel = false">Close</button></template>
    </QmsModal>

    <!-- MODAL: ADD EQUIPMENT -->
    <QmsModal v-model="showCreate" title="Add Equipment" :max-width="580">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Equipment ID</label><input v-model="form.id" class="qms-input bg-slate-50 text-slate-500" readonly /></div>
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Name *</label><input v-model="form.name" class="qms-input" placeholder="e.g. pH Meter" /></div>
        </div>
        <div class="grid grid-cols-3 gap-4">
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Type *</label><select v-model="form.type" class="qms-input"><option>Measurement</option><option>Processing</option><option>Packaging</option><option>Storage</option></select></div>
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Criticality</label><select v-model="form.criticality" class="qms-input"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Location</label><input v-model="form.location" class="qms-input" placeholder="e.g. Lab A" /></div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Manufacturer</label><input v-model="form.manufacturer" class="qms-input" /></div>
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Serial / Model No.</label><input v-model="form.serial_number" class="qms-input" /></div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Department</label><input v-model="form.department" class="qms-input" /></div>
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Cal. Interval (days)</label><input v-model="form.calibration_interval_days" type="number" class="qms-input" placeholder="365" /></div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Last Calibration</label><input v-model="form.last_calibration" type="date" class="qms-input" /></div>
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Next Calibration</label><input v-model="form.next_calibration" type="date" class="qms-input" /></div>
        </div>
        <div v-if="createError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ createError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreate = false">Cancel</button>
        <button class="btn-primary" :disabled="creating" @click="handleCreate">{{ creating ? 'Adding...' : 'Add Equipment' }}</button>
      </template>
    </QmsModal>

    <!-- MODAL: VIEW / EDIT (Phase 2: 7 tabs) -->
    <QmsModal v-if="selected" v-model="showView" :title="`${selected.name} — ${selected.id}`" :max-width="740">
      <!-- Status bar -->
      <div class="flex items-center p-3 rounded-xl border mb-4"
        :class="{ 'border-red-200 bg-red-50': computeStatus(selected) === 'overdue', 'border-amber-200 bg-amber-50': computeStatus(selected) === 'due_soon', 'border-emerald-200 bg-emerald-50': computeStatus(selected) === 'calibrated', 'border-slate-200 bg-slate-50': !['overdue','due_soon','calibrated'].includes(computeStatus(selected)) }">
        <div class="grid grid-cols-5 gap-4 flex-1 text-center text-[12px]">
          <div><div class="text-slate-500 text-[10.5px] uppercase tracking-wide">Status</div><div class="font-semibold mt-0.5 capitalize">{{ computeStatus(selected).replace('_', ' ') }}</div></div>
          <div><div class="text-slate-500 text-[10.5px] uppercase tracking-wide">Criticality</div><div class="font-semibold mt-0.5 capitalize">{{ selected.criticality ?? 'medium' }}</div></div>
          <div><div class="text-slate-500 text-[10.5px] uppercase tracking-wide">Last Cal.</div><div class="font-semibold mt-0.5">{{ selected.last_calibration ?? '-' }}</div></div>
          <div><div class="text-slate-500 text-[10.5px] uppercase tracking-wide">Next Cal.</div><div class="font-semibold mt-0.5">{{ selected.next_calibration ?? '-' }}</div></div>
          <div><div class="text-slate-500 text-[10.5px] uppercase tracking-wide">Open CAPAs</div><div class="font-semibold mt-0.5" :class="(selected.open_capas ?? 0) > 0 ? 'text-red-600' : 'text-emerald-600'">{{ selected.open_capas ?? 0 }}</div></div>
        </div>
      </div>

      <!-- 7 Sub tabs -->
      <div class="flex gap-1 p-1 bg-slate-100 rounded-xl mb-4 w-fit text-[12px] flex-wrap">
        <button v-for="t in viewTabs" :key="t.value"
          class="px-3 py-1.5 rounded-lg font-medium transition-all"
          :class="viewTab === t.value ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
          @click="viewTab = t.value">
          {{ t.label }}
          <span v-if="t.badge" class="ml-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{{ t.badge }}</span>
        </button>
      </div>

      <!-- DETAILS TAB -->
      <div v-if="viewTab === 'details'" class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-slate-50 rounded-lg px-3 py-2.5 text-[12.5px]"><div class="text-[10.5px] text-slate-400 uppercase mb-1">Type</div><div class="font-semibold text-slate-700">{{ selected.type }}</div></div>
          <div class="bg-slate-50 rounded-lg px-3 py-2.5 text-[12.5px]"><div class="text-[10.5px] text-slate-400 uppercase mb-1">Location</div><div class="font-semibold text-slate-700">{{ selected.location ?? '-' }}</div></div>
          <div class="bg-slate-50 rounded-lg px-3 py-2.5 text-[12.5px]"><div class="text-[10.5px] text-slate-400 uppercase mb-1">Manufacturer</div><div class="font-semibold text-slate-700">{{ selected.manufacturer ?? '-' }}</div></div>
          <div class="bg-slate-50 rounded-lg px-3 py-2.5 text-[12.5px]"><div class="text-[10.5px] text-slate-400 uppercase mb-1">Serial / Model</div><div class="font-semibold text-slate-700">{{ selected.serial_number ?? '-' }}</div></div>
          <div class="bg-slate-50 rounded-lg px-3 py-2.5 text-[12.5px]"><div class="text-[10.5px] text-slate-400 uppercase mb-1">Department</div><div class="font-semibold text-slate-700">{{ selected.department ?? '-' }}</div></div>
          <div class="bg-slate-50 rounded-lg px-3 py-2.5 text-[12.5px]"><div class="text-[10.5px] text-slate-400 uppercase mb-1">Cal. Interval</div><div class="font-semibold text-slate-700">{{ selected.calibration_interval_days ?? 365 }} days</div></div>
        </div>
        <hr class="border-slate-100" />
        <div class="grid grid-cols-2 gap-4">
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Last Calibration</label><input v-model="editForm.last_calibration" type="date" class="qms-input" /></div>
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Next Calibration</label><input v-model="editForm.next_calibration" type="date" class="qms-input" /></div>
        </div>
        <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Service Status</label><select v-model="editForm.status" class="qms-input"><option value="calibrated">Active</option><option value="out_of_service">Out of Service</option></select></div>
        <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Notes</label><textarea v-model="editForm.notes" class="qms-input resize-none" rows="2" /></div>
        <div v-if="editError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ editError }}</div>
      </div>

      <!-- CALIBRATIONS TAB (Phase 2: approval buttons) -->
      <div v-else-if="viewTab === 'calibrations'" class="space-y-4">
        <div v-if="can.recordCalibration" class="border border-blue-100 bg-blue-50/40 rounded-xl p-4 space-y-3">
          <h4 class="text-[13px] font-semibold text-slate-700">Record New Calibration</h4>
          <div class="grid grid-cols-3 gap-3">
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Date *</label><input v-model="calForm.calibration_date" type="date" class="qms-input text-[12px]" /></div>
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Result *</label><select v-model="calForm.result" class="qms-input text-[12px]"><option value="pass">Pass</option><option value="fail">Fail</option></select></div>
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Performed By</label><input v-model="calForm.performed_by" class="qms-input text-[12px]" placeholder="Name or lab" /></div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Notes</label><input v-model="calForm.notes" class="qms-input text-[12px]" /></div>
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Certificate (optional)</label><input type="file" accept=".pdf,.jpg,.png" class="qms-input text-[12px] py-1" @change="onCertFile" /></div>
          </div>
          <!-- Fail warning -->
          <div v-if="calForm.result === 'fail'" class="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-[12px] text-red-700">
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/></svg>
            A CAPA will be automatically created and equipment set to Out of Service.
          </div>
          <div v-if="calError" class="text-red-600 text-[12px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ calError }}</div>
          <button class="btn-primary text-[12.5px] py-1.5 px-4" :disabled="savingCal" @click="handleAddCalibration">{{ savingCal ? 'Saving...' : '+ Record Calibration' }}</button>
        </div>
        <div v-if="calibrations.length" class="space-y-2">
          <h4 class="text-[12.5px] font-semibold text-slate-600 uppercase tracking-wide">History ({{ calibrations.length }})</h4>
          <div v-for="(cal, i) in calibrations" :key="cal.id" class="p-3 rounded-xl border" :class="cal.result === 'pass' ? 'border-emerald-200 bg-emerald-50/30' : 'border-red-200 bg-red-50/30'">
            <div class="flex items-start gap-3">
              <div class="w-8 h-8 rounded-full flex items-center justify-center shrink-0" :class="cal.result === 'pass' ? 'bg-emerald-500' : 'bg-red-500'">
                <span class="text-white text-[11px] font-bold">{{ cal.result === 'pass' ? '✓' : '✗' }}</span>
              </div>
              <div class="flex-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-[13px] font-semibold text-slate-700">{{ cal.calibration_date }}</span>
                  <span class="px-2 py-0.5 rounded-full text-[11px] font-bold uppercase" :class="cal.result === 'pass' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'">{{ cal.result }}</span>
                  <span v-if="i === 0" class="text-[10.5px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded font-medium">Latest</span>
                  <!-- Phase 2: Approval status badge -->
                  <span class="text-[10.5px] px-1.5 py-0.5 rounded font-semibold"
                    :class="cal.approval_status === 'approved' ? 'bg-emerald-100 text-emerald-700' : cal.approval_status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'">
                    {{ cal.approval_status === 'approved' ? '✓ Approved' : cal.approval_status === 'rejected' ? '✗ Rejected' : '⏳ Pending Approval' }}
                  </span>
                </div>
                <div class="text-[12px] text-slate-500 mt-0.5">{{ cal.performed_by ? `By: ${cal.performed_by}` : '' }}{{ cal.notes ? ` · ${cal.notes}` : '' }}</div>
                <div v-if="cal.approved_name" class="text-[11.5px] text-emerald-600 mt-0.5">Approved by: {{ cal.approved_name }}</div>
                <div v-if="cal.rejection_reason" class="text-[11.5px] text-red-600 mt-0.5">Rejected: {{ cal.rejection_reason }}</div>
                <a v-if="cal.certificate_url" :href="cal.certificate_url" target="_blank" class="text-[11.5px] text-blue-600 hover:underline mt-0.5 inline-block">Certificate</a>
              </div>
              <!-- Phase 2: Approve/Reject buttons (QA Manager only) -->
              <div v-if="can.approveCalibration && cal.approval_status === 'pending'" class="flex flex-col gap-1 shrink-0">
                <button class="text-[11.5px] px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors font-semibold" @click="handleApproveCalibration(cal)">Approve</button>
                <button class="text-[11.5px] px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition-colors font-semibold" @click="handleRejectCalibration(cal)">Reject</button>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="py-6 text-center text-slate-400 text-[13px]">No calibration history recorded yet.</div>
      </div>

      <!-- MAINTENANCE TAB -->
      <div v-else-if="viewTab === 'maintenance'" class="space-y-4">
        <div v-if="can.addMaintenance" class="border border-amber-100 bg-amber-50/40 rounded-xl p-4 space-y-3">
          <h4 class="text-[13px] font-semibold text-slate-700">Add Maintenance Task</h4>
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Task Name *</label><input v-model="maintForm.task_name" class="qms-input text-[12px]" placeholder="e.g. Replace O-ring seals" /></div>
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Due Date</label><input v-model="maintForm.due_date" type="date" class="qms-input text-[12px]" /></div>
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Assigned To</label><input v-model="maintForm.assigned_to" class="qms-input text-[12px]" placeholder="Name or team" /></div>
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Priority</label><select v-model="maintForm.priority" class="qms-input text-[12px]"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></div>
          </div>
          <div v-if="maintError" class="text-red-600 text-[12px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ maintError }}</div>
          <button class="btn-primary text-[12.5px] py-1.5 px-4" :disabled="savingMaint" @click="handleAddTask">{{ savingMaint ? 'Saving...' : '+ Add Task' }}</button>
        </div>
        <div v-if="maintenanceTasks.length" class="space-y-2">
          <div v-for="task in maintenanceTasks" :key="task.id" class="flex items-start justify-between p-3 rounded-xl border transition-colors"
            :class="{ 'border-red-200 bg-red-50/30': task.is_overdue, 'border-emerald-200 bg-emerald-50/30': task.status === 'completed', 'border-slate-200': !task.is_overdue && task.status !== 'completed' }">
            <div class="flex items-start gap-3">
              <div class="w-5 h-5 rounded border-2 mt-0.5 cursor-pointer flex items-center justify-center shrink-0"
                :class="task.status === 'completed' ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300 hover:border-emerald-400'"
                @click="task.status !== 'completed' && can.addMaintenance && handleCompleteTask(task)">
                <svg v-if="task.status === 'completed'" class="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <div>
                <div class="text-[13px] font-semibold text-slate-700" :class="task.status === 'completed' ? 'line-through text-slate-400' : ''">{{ task.task_name }}</div>
                <div class="text-[11.5px] text-slate-500 mt-0.5">
                  <span v-if="task.due_date" :class="task.is_overdue ? 'text-red-600 font-semibold' : ''">Due: {{ task.due_date }}{{ task.is_overdue ? ' !' : '' }}</span>
                  <span v-if="task.assigned_to"> · {{ task.assigned_to }}</span>
                </div>
              </div>
            </div>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize shrink-0"
              :class="{ 'bg-red-100 text-red-700': task.priority === 'critical', 'bg-amber-100 text-amber-700': task.priority === 'high', 'bg-blue-100 text-blue-700': task.priority === 'medium', 'bg-slate-100 text-slate-500': task.priority === 'low' }">{{ task.priority }}</span>
          </div>
        </div>
        <div v-else class="py-6 text-center text-slate-400 text-[13px]">No maintenance tasks yet.</div>
      </div>

      <!-- Phase 2: CAPA TAB -->
      <div v-else-if="viewTab === 'capa'" class="space-y-4">
        <div class="flex items-center justify-between">
          <p class="text-[12.5px] text-slate-500">Corrective & Preventive Actions linked to this equipment.</p>
          <button v-if="can.createCapa" class="btn-primary text-[12.5px] py-1.5 px-3" @click="openCreateCapa">+ Create CAPA</button>
        </div>
        <div v-if="equipmentCapas.length" class="space-y-3">
          <div v-for="capa in equipmentCapas" :key="capa.id" class="border rounded-xl p-4"
            :class="capa.severity === 'critical' ? 'border-red-200 bg-red-50/20' : capa.severity === 'high' ? 'border-orange-200 bg-orange-50/20' : 'border-slate-200'">
            <div class="flex items-start justify-between">
              <div class="flex-1">
                <div class="flex items-center gap-2 mb-1 flex-wrap">
                  <span class="text-[10.5px] font-bold px-2 py-0.5 rounded-full uppercase"
                    :class="(capa.priority || capa.severity) === 'high' ? 'bg-orange-100 text-orange-700' : (capa.priority || capa.severity) === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'">
                    {{ (capa.priority || capa.severity || 'medium').toUpperCase() }}
                  </span>
                  <span class="text-[10.5px] font-bold px-2 py-0.5 rounded-full capitalize"
                    :class="capa.stage === 'closed' ? 'bg-emerald-100 text-emerald-700' : capa.stage === 'verification' ? 'bg-purple-100 text-purple-700' : capa.stage === 'investigation' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'">
                    {{ (capa.stage || 'investigation').replace('_', ' ') }}
                  </span>
                  <span v-if="capa.auto_triggered" class="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-medium">Auto-triggered</span>
                </div>
                <div class="text-[13.5px] font-semibold text-slate-800">{{ capa.title }}</div>
                <div class="text-[12px] text-slate-500 mt-0.5">{{ capa.description }}</div>
                <div v-if="capa.due_date" class="text-[11.5px] mt-1" :class="capa.due_date < new Date().toISOString().split('T')[0] && capa.status !== 'closed' ? 'text-red-600 font-semibold' : 'text-slate-400'">
                  Due: {{ capa.due_date }}
                </div>
              </div>
              <div class="flex flex-col gap-1 shrink-0 ml-3">
                <button v-if="can.reviewCapa && capa.status === 'in_progress'" class="text-[11.5px] px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors font-semibold" @click="handleReviewCapa(capa)">Review</button>
                <button v-if="can.approveCapa && capa.status === 'reviewed'" class="text-[11.5px] px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition-colors font-semibold" @click="handleApproveCapa(capa)">Approve</button>
                <button v-if="can.closeCapa && capa.status === 'approved'" class="text-[11.5px] px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors font-semibold" @click="handleCloseCapa(capa)">Close</button>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="py-8 text-center text-slate-400 text-[13px]">
          <p>No CAPAs linked to this equipment.</p>
          <p class="text-[12px] mt-1">CAPAs are auto-created when calibration fails.</p>
        </div>
      </div>

      <!-- Phase 2: TRACEABILITY TAB -->
      <div v-else-if="viewTab === 'traceability'" class="space-y-4">
        <!-- Impact analysis banner -->
        <div v-if="impactAnalysis" class="border border-red-200 bg-red-50 rounded-xl p-4">
          <div class="flex items-center gap-2 mb-2">
            <svg class="w-5 h-5 text-red-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/></svg>
            <span class="text-[13px] font-bold text-red-800">Impact Alert: {{ impactAnalysis.impactedCount }} potentially affected record(s)</span>
          </div>
          <p class="text-[12px] text-red-700">Calibration failed on {{ impactAnalysis.failureDate }}. Last valid calibration: {{ impactAnalysis.lastValidDate }}. Records used during this period may be affected.</p>
        </div>
        <div v-else-if="computeStatus(selected) === 'overdue'" class="border border-amber-200 bg-amber-50 rounded-xl px-4 py-3 text-[12.5px] text-amber-700">
          Equipment is overdue for calibration. Run impact analysis to check affected records.
          <button class="ml-2 font-semibold underline" @click="runImpactAnalysis">Run Analysis</button>
        </div>

        <!-- Log usage -->
        <div v-if="can.logUsage" class="border border-slate-200 bg-slate-50/50 rounded-xl p-4 space-y-3">
          <h4 class="text-[13px] font-semibold text-slate-700">Log Equipment Usage</h4>
          <div class="grid grid-cols-3 gap-3">
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Usage Type</label>
              <select v-model="usageForm.usage_type" class="qms-input text-[12px]">
                <option value="production">Production</option>
                <option value="qc_test">QC Test</option>
                <option value="maintenance">Maintenance</option>
                <option value="calibration">Calibration</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Reference ID (batch/test)</label><input v-model="usageForm.reference_id" class="qms-input text-[12px]" placeholder="e.g. BATCH-001" /></div>
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Date Used</label><input v-model="usageForm.date_used" type="date" class="qms-input text-[12px]" /></div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Operator</label><input v-model="usageForm.operator" class="qms-input text-[12px]" placeholder="Name" /></div>
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Notes</label><input v-model="usageForm.notes" class="qms-input text-[12px]" /></div>
          </div>
          <button class="btn-primary text-[12.5px] py-1.5 px-4" :disabled="savingUsage" @click="handleLogUsage">{{ savingUsage ? 'Saving...' : '+ Log Usage' }}</button>
        </div>

        <!-- Usage history -->
        <div>
          <h4 class="text-[12.5px] font-semibold text-slate-600 uppercase tracking-wide mb-2">Usage History</h4>
          <div v-if="usageHistory.length" class="space-y-2">
            <div v-for="u in usageHistory" :key="u.id" class="flex items-center justify-between p-3 border border-slate-200 rounded-xl hover:border-blue-200 transition-colors">
              <div class="flex items-center gap-3">
                <span class="text-[10.5px] font-bold px-2 py-0.5 rounded-full"
                  :class="u.usage_type === 'production' ? 'bg-blue-100 text-blue-700' : u.usage_type === 'qc_test' ? 'bg-purple-100 text-purple-700' : u.usage_type === 'calibration' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'">
                  {{ u.usage_type.replace('_', ' ') }}
                </span>
                <div>
                  <div class="text-[12.5px] font-medium text-slate-700">{{ u.date_used }}</div>
                  <div class="text-[11.5px] text-slate-400">{{ u.reference_id ? `Ref: ${u.reference_id}` : '' }}{{ u.operator ? ` · ${u.operator}` : '' }}</div>
                </div>
              </div>
              <div v-if="impactedItems.some((i) => i.id === u.id)" class="text-[11px] bg-red-100 text-red-700 font-semibold px-2 py-0.5 rounded-full">Potentially Affected</div>
            </div>
          </div>
          <div v-else class="py-6 text-center text-slate-400 text-[13px]">No usage records yet.</div>
        </div>
      </div>

      <!-- DOCUMENTS TAB -->
      <div v-else-if="viewTab === 'documents'" class="space-y-4">
        <div class="border border-slate-200 bg-slate-50/50 rounded-xl p-4 space-y-3">
          <h4 class="text-[13px] font-semibold text-slate-700">Upload Document</h4>
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Document Name *</label><input v-model="docForm.name" class="qms-input text-[12px]" placeholder="e.g. Calibration SOP" /></div>
            <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">Document Type</label><select v-model="docForm.doc_type" class="qms-input text-[12px]"><option value="SOP">SOP</option><option value="Manual">Manual</option><option value="Calibration Procedure">Calibration Procedure</option><option value="Certificate">Certificate</option><option value="Other">Other</option></select></div>
          </div>
          <div><label class="block text-[11.5px] font-medium text-slate-600 mb-1">File *</label><input type="file" accept=".pdf,.doc,.docx,.png,.jpg" class="qms-input text-[12px] py-1" @change="onDocFile" /></div>
          <div v-if="docError" class="text-red-600 text-[12px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ docError }}</div>
          <button class="btn-primary text-[12.5px] py-1.5 px-4" :disabled="uploadingDoc" @click="handleUploadDoc">{{ uploadingDoc ? 'Uploading...' : '+ Upload Document' }}</button>
        </div>
        <div v-if="equipmentDocs.length" class="space-y-2">
          <div v-for="doc in equipmentDocs" :key="doc.id" class="flex items-center justify-between p-3 border border-slate-200 rounded-xl">
            <div><div class="text-[13px] font-semibold text-slate-700">{{ doc.name }}</div><div class="text-[11.5px] text-slate-400 mt-0.5">{{ doc.doc_type }} · {{ doc.file_name }}</div></div>
            <div class="flex items-center gap-2">
              <span class="bg-blue-50 text-blue-700 text-[11.5px] px-2 py-0.5 rounded font-medium">{{ doc.doc_type }}</span>
              <a v-if="doc.file_path" :href="getDocUrl(doc.file_path)" target="_blank" class="text-blue-600 text-[12.5px] hover:underline">Download</a>
              <button class="text-red-400 text-[12.5px] hover:underline" @click="handleDeleteDoc(doc)">Delete</button>
            </div>
          </div>
        </div>
        <div v-else class="py-6 text-center text-slate-400 text-[13px]">No documents uploaded yet.</div>
      </div>

      <!-- AUDIT LOG TAB -->
      <div v-else-if="viewTab === 'audit'">
        <div v-if="auditLog.length">
          <div v-for="entry in auditLog" :key="entry.id" class="flex items-start gap-3 py-2.5 border-b border-slate-100 last:border-0">
            <div class="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 bg-slate-100">
              <svg class="w-3.5 h-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div class="flex-1">
              <div class="text-[12.5px] font-medium text-slate-700">{{ entry.description }}</div>
              <div class="text-[11px] text-slate-400 mt-0.5 capitalize">{{ entry.action.replace('_', ' ') }}</div>
            </div>
            <div class="text-[11px] text-slate-400 shrink-0">{{ new Date(entry.created_at).toLocaleString() }}</div>
          </div>
        </div>
        <div v-else class="py-8 text-center text-slate-400 text-[13px]">No audit log entries yet.</div>
      </div>

      <template #footer>
        <button class="btn-outline" @click="showView = false">Close</button>
        <button v-if="viewTab === 'details'" class="btn-primary" :disabled="saving" @click="handleSaveEquipment">{{ saving ? 'Saving...' : 'Save Changes' }}</button>
      </template>
    </QmsModal>

    <!-- MODAL: Create CAPA from Equipment -->
    <QmsModal v-model="showCreateCapa" title="Create CAPA" :max-width="540" @update:modelValue="(v) => { if (!v) showView = true }">
      <div class="space-y-4">
        <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Title *</label><input v-model="capaForm.title" class="qms-input" placeholder="Brief title of the issue" /></div>
        <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Description</label><textarea v-model="capaForm.description" class="qms-input resize-none" rows="3" /></div>
        <div class="grid grid-cols-2 gap-4">
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Severity</label>
            <select v-model="capaForm.severity" class="qms-input">
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
            </select>
          </div>
          <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Due Date</label><input v-model="capaForm.due_date" type="date" class="qms-input" /></div>
        </div>
        <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Root Cause</label><textarea v-model="capaForm.root_cause" class="qms-input resize-none" rows="2" /></div>
        <div><label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Corrective Action</label><textarea v-model="capaForm.corrective_action" class="qms-input resize-none" rows="2" /></div>
        <div v-if="capaError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ capaError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreateCapa = false; showView = true">Cancel</button>
        <button class="btn-primary" :disabled="savingCapa" @click="handleCreateCapa">{{ savingCapa ? 'Saving...' : 'Create CAPA' }}</button>
      </template>
    </QmsModal>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'Equipment - QMS Pro' })
const supabase = useSupabaseClient() as any
const { currentUser } = useAuth()

// ── Composables ───────────────────────────────
const {
  equipment, loading, calibrations, maintenanceTasks, equipmentDocs,
  auditLog, allAlerts, stats, equipmentCapas, usageHistory, impactedItems,
  computeStatus, getStatusColor, getCriticalityColor,
  fetchEquipment, createEquipment, updateEquipment, updateCalibration,
  fetchCalibrationHistory, addCalibration, approveCalibration, rejectCalibration,
  fetchMaintenanceTasks, addMaintenanceTask, completeMaintenanceTask,
  fetchEquipmentDocs, uploadEquipmentDoc, deleteEquipmentDoc, getDocUrl,
  fetchEquipmentCapas, fetchUsageHistory, logUsage, analyzeImpact,
  fetchAuditLog,
} = useEquipment()

const { can, loadRole } = useAuthRoles()

const criticalAlerts = computed(() => allAlerts.value.filter((a: any) => a.severity === 'critical'))

// ── Filters ───────────────────────────────────
const search            = ref('')
const filterStatus      = ref('')
const filterCriticality = ref('')
const filterType        = ref('')

const filteredEquipment = computed(() => {
  let list = equipment.value
  if (search.value) {
    const s = search.value.toLowerCase()
    list = list.filter((e: any) =>
      e.name?.toLowerCase().includes(s) ||
      e.id?.toLowerCase().includes(s) ||
      e.location?.toLowerCase().includes(s)
    )
  }
  if (filterStatus.value)      list = list.filter((e: any) => computeStatus(e) === filterStatus.value)
  if (filterCriticality.value) list = list.filter((e: any) => e.criticality === filterCriticality.value)
  if (filterType.value)        list = list.filter((e: any) => e.type === filterType.value)
  return list
})

// ── Create ────────────────────────────────────
const showCreate  = ref(false)
const creating    = ref(false)
const createError = ref('')
const form = reactive({
  id: '', name: '', type: 'Measurement', location: '', criticality: 'medium',
  manufacturer: '', serial_number: '', department: '',
  last_calibration: '', next_calibration: '',
  calibration_interval_days: 365, purchased_date: '', warranty_expiry: '',
})

function openCreate() {
  const rand = String(Math.floor(Math.random() * 9000) + 1000)
  Object.assign(form, { id: `EQ-${new Date().getFullYear()}-${rand}`, name: '', type: 'Measurement', location: '', criticality: 'medium', manufacturer: '', serial_number: '', department: '', last_calibration: '', next_calibration: '', calibration_interval_days: 365, purchased_date: '', warranty_expiry: '' })
  createError.value = ''
  showCreate.value = true
}

async function handleCreate() {
  if (!form.name) { createError.value = 'Name is required.'; return }
  creating.value = true; createError.value = ''
  try { await createEquipment({ ...form }); showCreate.value = false }
  catch (e: any) { createError.value = e.message }
  finally { creating.value = false }
}

// ── View / Edit ───────────────────────────────
const showView  = ref(false)
const selected  = ref<any>(null)
const viewTab   = ref('details')
const saving    = ref(false)
const editError = ref('')
const editForm  = reactive({ last_calibration: '', next_calibration: '', status: 'calibrated', notes: '' })
const impactAnalysis = ref<any>(null)

// Phase 2: 7 tabs including CAPA and Traceability
const viewTabs = computed(() => [
  { label: 'Details',       value: 'details' },
  { label: 'Calibrations',  value: 'calibrations', badge: calibrations.value.filter((c: any) => c.result === 'fail' || c.approval_status === 'pending').length || null },
  { label: 'Maintenance',   value: 'maintenance',  badge: maintenanceTasks.value.filter((t: any) => t.is_overdue).length || null },
  { label: 'CAPA',          value: 'capa',         badge: equipmentCapas.value.filter((c: any) => c.stage !== 'closed').length || null },
  { label: 'Traceability',  value: 'traceability', badge: impactedItems.value.length || null },
  { label: 'Documents',     value: 'documents' },
  { label: 'Audit Log',     value: 'audit' },
])

// Navigate to CAPA module filtered by this equipment
function viewEquipmentCapas(row: any) {
  // Store the equipment filter in sessionStorage so CAPA page can pick it up
  sessionStorage.setItem('capa_filter_source_id', row.id)
  sessionStorage.setItem('capa_filter_source_name', row.name)
  navigateTo('/capa')
}

// Open equipment detail directly on a specific tab
async function openViewOnTab(row: any, tab: string) {
  await openView(row)
  viewTab.value = tab
}

async function openView(row: any) {
  selected.value = row
  viewTab.value  = 'details'
  editForm.last_calibration = row.last_calibration ?? ''
  editForm.next_calibration = row.next_calibration ?? ''
  editForm.status           = row.status === 'out_of_service' ? 'out_of_service' : 'calibrated'
  editForm.notes            = row.notes ?? ''
  editError.value = ''
  impactAnalysis.value = null
  showView.value = true
  await Promise.all([
    fetchCalibrationHistory(row.id),
    fetchMaintenanceTasks(row.id),
    fetchEquipmentDocs(row.id),
    fetchEquipmentCapas(row.id),
    fetchUsageHistory(row.id),
    fetchAuditLog(row.id),
  ])
}

async function handleSaveEquipment() {
  if (!selected.value) return
  saving.value = true; editError.value = ''
  try {
    await updateEquipment(selected.value.id, { last_calibration: editForm.last_calibration || null, next_calibration: editForm.next_calibration || null, status: editForm.status, notes: editForm.notes })
    showView.value = false
  } catch (e: any) { editError.value = e.message }
  finally { saving.value = false }
}

async function quickCalibrate(row: any) {
  if (!confirm(`Record a quick calibration for ${row.name} today?`)) return
  await updateCalibration(row.id)
}

// ── Calibration ───────────────────────────────
const savingCal   = ref(false)
const calError    = ref('')
const calCertFile = ref<File | null>(null)
const calForm     = reactive({ calibration_date: new Date().toISOString().split('T')[0], result: 'pass', performed_by: '', notes: '' })

function onCertFile(e: Event) {
  calCertFile.value = (e.target as HTMLInputElement).files?.[0] ?? null
}

async function handleAddCalibration() {
  if (!calForm.calibration_date) { calError.value = 'Date is required.'; return }
  savingCal.value = true; calError.value = ''
  try {
    await addCalibration(selected.value.id, calForm, calCertFile.value)
    Object.assign(calForm, { calibration_date: new Date().toISOString().split('T')[0], result: 'pass', performed_by: '', notes: '' })
    calCertFile.value = null
    // Refresh CAPAs in case auto-CAPA was created
    await fetchEquipmentCapas(selected.value.id)
  } catch (e: any) { calError.value = e.message }
  finally { savingCal.value = false }
}

// Phase 2: Approval
async function handleApproveCalibration(cal: any) {
  const approverName = prompt('Enter your full name as electronic signature:')
  if (!approverName?.trim()) return
  await approveCalibration(cal.id, approverName.trim())
}

async function handleRejectCalibration(cal: any) {
  const reason = prompt('Enter reason for rejection:')
  if (!reason?.trim()) return
  await rejectCalibration(cal.id, reason.trim())
}

// ── Maintenance ───────────────────────────────
const savingMaint = ref(false)
const maintError  = ref('')
const maintForm   = reactive({ task_name: '', due_date: '', assigned_to: '', priority: 'medium', notes: '' })

async function handleAddTask() {
  if (!maintForm.task_name) { maintError.value = 'Task name is required.'; return }
  savingMaint.value = true; maintError.value = ''
  try { await addMaintenanceTask(selected.value.id, maintForm); Object.assign(maintForm, { task_name: '', due_date: '', assigned_to: '', priority: 'medium', notes: '' }) }
  catch (e: any) { maintError.value = e.message }
  finally { savingMaint.value = false }
}

async function handleCompleteTask(task: any) {
  await completeMaintenanceTask(task.id, selected.value.id)
}

// ── Phase 2: CAPA ─────────────────────────────
const showCreateCapa = ref(false)
const savingCapa     = ref(false)
const capaError      = ref('')
const capaForm       = reactive({ title: '', description: '', severity: 'medium', due_date: '', root_cause: '', corrective_action: '' })

function openCreateCapa() {
  Object.assign(capaForm, { title: '', description: '', severity: 'medium', due_date: '', root_cause: '', corrective_action: '' })
  capaError.value = ''
  showView.value = false        // close equipment modal first
  showCreateCapa.value = true
}

async function handleCreateCapa() {
  if (!capaForm.title) { capaError.value = 'Title is required.'; return }
  savingCapa.value = true; capaError.value = ''
  try {
    const { error } = await supabase.from('capa_issues').insert({
      title:             capaForm.title,
      description:       capaForm.description || null,
      priority:          capaForm.severity || 'medium',
      severity:          capaForm.severity || 'medium',
      stage:             'investigation',
      due_date:          capaForm.due_date || null,
      root_cause:        capaForm.root_cause || null,
      corrective_action: capaForm.corrective_action || null,
      source_type:       'equipment',
      source_id:         selected.value.id,
      auto_triggered:    false,
    })
    if (error) throw error
    showCreateCapa.value = false
    await fetchEquipmentCapas(selected.value.id)
    await fetchEquipment()
    showView.value = true        // reopen equipment modal
    viewTab.value = 'capa'       // land on CAPA tab
  } catch (e: any) { capaError.value = e.message }
  finally { savingCapa.value = false }
}

async function handleApproveCapa(capa: any) {
  const notes = prompt('Approval notes (optional):') ?? ''
  await useCAPA().approveCapa(capa.id, notes)
  await fetchEquipmentCapas(selected.value.id)
}

async function handleCloseCapa(capa: any) {
  const notes = prompt('Closure notes *:')
  if (!notes?.trim()) return
  // Close in capa_issues using stage = closed (matches CAPA module)
  await supabase.from('capa_issues').update({
    stage: 'closed',
    closed_date: new Date().toISOString().split('T')[0],
    approval_name: currentUser.value?.full_name ?? 'QA Manager',
    approval_date: new Date().toISOString(),
  }).eq('id', capa.id)
  await fetchEquipmentCapas(selected.value.id)
  await fetchEquipment()
}

async function moveCapaStage(capa: any, stage: string) {
  await supabase.from('capa_issues').update({ stage }).eq('id', capa.id)
  await fetchEquipmentCapas(selected.value.id)
}

function goToCapaModule(capa: any) {
  // Navigate to CAPA module - the CAPA will be visible there
  navigateTo('/capa')
}

// ── Phase 2: Traceability ─────────────────────
const savingUsage  = ref(false)
const usageForm    = reactive({ usage_type: 'production', reference_id: '', date_used: new Date().toISOString().split('T')[0], operator: '', notes: '' })

async function handleLogUsage() {
  savingUsage.value = true
  try {
    await logUsage(selected.value.id, usageForm)
    Object.assign(usageForm, { usage_type: 'production', reference_id: '', date_used: new Date().toISOString().split('T')[0], operator: '', notes: '' })
  } catch (e: any) { console.error(e) }
  finally { savingUsage.value = false }
}

async function runImpactAnalysis() {
  impactAnalysis.value = await analyzeImpact(selected.value.id)
}

// ── Documents ─────────────────────────────────
const uploadingDoc = ref(false)
const docError     = ref('')
const docFileRef   = ref<File | null>(null)
const docForm      = reactive({ name: '', doc_type: 'SOP' })

function onDocFile(e: Event) { docFileRef.value = (e.target as HTMLInputElement).files?.[0] ?? null }

async function handleUploadDoc() {
  if (!docForm.name || !docFileRef.value) { docError.value = 'Name and file are required.'; return }
  uploadingDoc.value = true; docError.value = ''
  try { await uploadEquipmentDoc(selected.value.id, docForm, docFileRef.value); Object.assign(docForm, { name: '', doc_type: 'SOP' }); docFileRef.value = null }
  catch (e: any) { docError.value = e.message }
  finally { uploadingDoc.value = false }
}

async function handleDeleteDoc(doc: any) {
  if (!confirm(`Delete "${doc.name}"?`)) return
  await deleteEquipmentDoc(doc.id, doc.file_path, selected.value.id)
}

// ── Alerts + Export ───────────────────────────
const showAlertsPanel = ref(false)

function exportCSV() {
  const rows = [
    ['ID','Name','Type','Location','Criticality','Status','Last Cal.','Next Cal.','Open Maint.','Open CAPAs'],
    ...equipment.value.map((e: any) => [e.id, e.name, e.type, e.location ?? '', e.criticality ?? 'medium', computeStatus(e), e.last_calibration ?? '', e.next_calibration ?? '', e.open_maintenance_count ?? 0, e.open_capas ?? 0])
  ]
  const csv  = rows.map(r => r.map(String).map(v => `"${v}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a'); a.href = url; a.download = `equipment-${new Date().toISOString().split('T')[0]}.csv`; a.click(); URL.revokeObjectURL(url)
}

onMounted(async () => {
  await loadRole()
  await fetchEquipment()
})
</script>