<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Production Management</h1>
        <p class="page-subtitle">Monitor and manage production batches and schedules</p>
      </div>
      <button class="btn-primary" @click="showCreate = true">
        <IconPlus class="w-4 h-4" /> New Batch
      </button>
    </div>

    <div class="grid grid-cols-4 gap-4 mb-6">
      <StatCard label="Active Batches" :value="String(stats.active)" color="blue">
        <template #icon><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 3H8L4 7h16l-4-4z"/></svg></template>
      </StatCard>
      <StatCard label="Completed Today" :value="String(stats.completedToday)" color="green">
        <template #icon><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg></template>
      </StatCard>
      <StatCard label="On Hold" :value="String(stats.onHold)" color="red">
        <template #icon><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="10" y1="15" x2="10" y2="9"/><line x1="14" y1="15" x2="14" y2="9"/></svg></template>
      </StatCard>
      <StatCard label="Yield Rate" :value="stats.yieldRate" color="green">
        <template #icon><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/></svg></template>
      </StatCard>
    </div>

    <div class="card">
      <div class="flex gap-3 mb-5 items-center">
        <div class="relative flex-1">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input v-model="search" class="qms-input pl-9" placeholder="Search batches..." @input="applyFilters" />
        </div>
        <select v-model="filterProduct" class="qms-select" @change="applyFilters">
          <option value="">Filter by product</option>
          <option>Whole Milk</option><option>Greek Yogurt</option><option>Cheddar Cheese</option><option>Butter</option><option>Heavy Cream</option>
        </select>
        <select v-model="filterStatus" class="qms-select" @change="applyFilters">
          <option value="">Filter by status</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="on_hold">On Hold</option>
        </select>
      </div>

      <div v-if="loading" class="py-12 text-center text-slate-400">Loading batches...</div>
      <div v-else-if="batches.length === 0" class="py-12 text-center text-slate-400">No batches found.</div>
      <div v-else class="overflow-x-auto">
        <table class="qms-table">
          <thead>
            <tr><th>Batch ID</th><th>Product</th><th>Start Time</th><th>Line</th><th>Quantity</th><th>Status</th><th>QC Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            <tr v-for="b in batches" :key="b.id">
              <td class="font-mono text-[12.5px] text-slate-500">{{ b.id }}</td>
              <td>{{ b.product }}</td>
              <td>{{ fmt.formatDateTime(b.start_time) }}</td>
              <td>{{ b.line }}</td>
              <td>{{ b.quantity }} {{ b.unit }}</td>
              <td><QmsBadge :status="b.status" :label="fmt.statusLabel(b.status)" /></td>
              <td><QmsBadge :status="b.qc_status" :label="fmt.statusLabel(b.qc_status)" /></td>
              <td>
                <button class="text-blue-600 text-[13px] hover:underline" @click="openDetails(b)">View Details</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Create Batch Modal -->
    <QmsModal v-model="showCreate" title="New Batch" :max-width="520">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Batch ID</label>
            <input v-model="form.id" class="qms-input" placeholder="e.g. B-2351" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Product</label>
            <select v-model="form.product" class="qms-select w-full">
              <option>Whole Milk</option><option>Greek Yogurt</option><option>Cheddar Cheese</option><option>Butter</option><option>Heavy Cream</option>
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Line</label>
            <select v-model="form.line" class="qms-select w-full">
              <option>Line 1</option><option>Line 2</option><option>Line 3</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Quantity</label>
            <div class="flex gap-2">
              <input v-model="form.quantity" class="qms-input flex-1" placeholder="5000" type="number" />
              <select v-model="form.unit" class="qms-select w-20"><option>L</option><option>kg</option></select>
            </div>
          </div>
        </div>
        <div v-if="createError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ createError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showCreate = false">Cancel</button>
        <button class="btn-primary" :disabled="creating" @click="handleCreate">
          <span v-if="creating">Creating...</span>
          <span v-else>Create Batch</span>
        </button>
      </template>
    </QmsModal>

    <!-- View / Edit Details Modal -->
    <QmsModal v-if="selected" v-model="showDetails" :title="`Batch ${selected.id}`" :max-width="560">
      <div class="space-y-4">
        <!-- Read-only info -->
        <div class="grid grid-cols-2 gap-4">
          <div class="bg-slate-50 rounded-lg px-4 py-3">
            <p class="text-[11px] text-slate-400 uppercase tracking-wide mb-1">Product</p>
            <p class="text-[13.5px] font-medium text-slate-700">{{ selected.product }}</p>
          </div>
          <div class="bg-slate-50 rounded-lg px-4 py-3">
            <p class="text-[11px] text-slate-400 uppercase tracking-wide mb-1">Line</p>
            <p class="text-[13.5px] font-medium text-slate-700">{{ selected.line }}</p>
          </div>
          <div class="bg-slate-50 rounded-lg px-4 py-3">
            <p class="text-[11px] text-slate-400 uppercase tracking-wide mb-1">Quantity</p>
            <p class="text-[13.5px] font-medium text-slate-700">{{ selected.quantity }} {{ selected.unit }}</p>
          </div>
          <div class="bg-slate-50 rounded-lg px-4 py-3">
            <p class="text-[11px] text-slate-400 uppercase tracking-wide mb-1">Start Time</p>
            <p class="text-[13.5px] font-medium text-slate-700">{{ fmt.formatDateTime(selected.start_time) }}</p>
          </div>
        </div>

        <hr class="border-slate-100" />

        <!-- Editable Status Fields -->
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Batch Status</label>
            <select v-model="editForm.status" class="qms-select w-full">
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="on_hold">On Hold</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">QC Status</label>
            <select v-model="editForm.qc_status" class="qms-select w-full">
              <option value="pending">Pending</option>
              <option value="passed">Passed</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Notes</label>
          <textarea v-model="editForm.notes" class="qms-input resize-none" rows="3" placeholder="Add batch notes..." />
        </div>

        <div v-if="editError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ editError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showDetails = false">Close</button>
        <button class="btn-primary" :disabled="saving" @click="handleSave">
          <span v-if="saving">Saving...</span>
          <span v-else>Save Changes</span>
        </button>
      </template>
    </QmsModal>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'Production – QMS Pro' })
const fmt = useFormatters()
const { batches, stats, loading, fetchBatches, createBatch, updateBatch } = useProduction()

const search = ref('')
const filterProduct = ref('')
const filterStatus = ref('')
const showCreate = ref(false)
const creating = ref(false)
const createError = ref('')
const form = reactive({ id: '', product: 'Whole Milk', line: 'Line 1', quantity: '', unit: 'L' })

// Detail / Edit state
const showDetails = ref(false)
const selected = ref<any>(null)
const editForm = reactive({ status: '', qc_status: '', notes: '' })
const saving = ref(false)
const editError = ref('')

onMounted(() => fetchBatches())

function applyFilters() {
  fetchBatches({ search: search.value, product: filterProduct.value, status: filterStatus.value })
}

function openDetails(batch: any) {
  selected.value = batch
  editForm.status = batch.status
  editForm.qc_status = batch.qc_status
  editForm.notes = batch.notes ?? ''
  editError.value = ''
  showDetails.value = true
}

async function handleSave() {
  if (!selected.value) return
  saving.value = true
  editError.value = ''
  try {
    await updateBatch(selected.value.id, {
      status: editForm.status,
      qc_status: editForm.qc_status,
      notes: editForm.notes,
    })
    showDetails.value = false
  } catch (e: any) {
    editError.value = e.message
  } finally {
    saving.value = false
  }
}

async function handleCreate() {
  creating.value = true
  createError.value = ''
  try {
    await createBatch({ ...form, status: 'in_progress', qc_status: 'pending' })
    showCreate.value = false
    Object.assign(form, { id: '', product: 'Whole Milk', line: 'Line 1', quantity: '', unit: 'L' })
  } catch (e: any) {
    createError.value = e.message
  } finally {
    creating.value = false
  }
}
</script>