<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">User Management</h1>
        <p class="page-subtitle">Manage team members, roles and access</p>
      </div>
      <button class="btn-primary flex items-center gap-2" @click="showInvite = true">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
        Invite User
      </button>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-5 gap-3 mb-6">
      <div v-for="s in userStats" :key="s.label" class="card py-4 text-center">
        <div class="text-[24px] font-bold" :class="s.color">{{ s.value }}</div>
        <div class="text-[11.5px] text-slate-500 mt-0.5">{{ s.label }}</div>
      </div>
    </div>

    <!-- Filters -->
    <div class="card mb-5">
      <div class="flex items-center gap-3 flex-wrap">
        <div class="relative flex-1 min-w-[220px]">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="search" class="qms-input pl-9" placeholder="Search name or email..." />
        </div>
        <select v-model="filterRole" class="qms-input w-[160px]">
          <option value="">All Roles</option>
          <option v-for="r in roleList" :key="r.name" :value="r.name">{{ r.label }}</option>
        </select>
        <select v-model="filterStatus" class="qms-input w-[140px]">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden p-0">
      <div v-if="loading" class="py-12 text-center text-slate-400 text-[13px]">Loading users...</div>
      <div v-else-if="!filtered.length" class="py-12 text-center text-slate-400 text-[13px]">No users found</div>
      <table v-else class="w-full">
        <thead>
          <tr class="border-b border-slate-100">
            <th class="text-left px-6 py-3.5 text-[11.5px] font-semibold text-slate-500 uppercase tracking-wide">User</th>
            <th class="text-left px-4 py-3.5 text-[11.5px] font-semibold text-slate-500 uppercase tracking-wide">Role</th>
            <th class="text-left px-4 py-3.5 text-[11.5px] font-semibold text-slate-500 uppercase tracking-wide">Department</th>
            <th class="text-left px-4 py-3.5 text-[11.5px] font-semibold text-slate-500 uppercase tracking-wide">Status</th>
            <th class="text-right px-6 py-3.5 text-[11.5px] font-semibold text-slate-500 uppercase tracking-wide">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="u in filtered" :key="u.id"
            class="border-b border-slate-50 hover:bg-slate-50/70 transition-colors"
            :class="u.status === 'inactive' ? 'opacity-60' : ''"
          >
            <td class="px-6 py-4">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-[13px] shrink-0"
                  :style="{ background: avatarColor(u.full_name) }">
                  {{ (u.initials || u.full_name?.slice(0,2) || '??').toUpperCase() }}
                </div>
                <div>
                  <div class="text-[13.5px] font-semibold text-slate-800">{{ u.full_name || 'Unnamed User' }}</div>
                  <div class="text-[12px] text-slate-400">{{ u.email || '—' }}</div>
                </div>
              </div>
            </td>
            <td class="px-4 py-4">
              <span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold text-white" :class="roleBadgeColor(u.role)">
                {{ roleLabel(u.role) }}
              </span>
            </td>
            <td class="px-4 py-4 text-[13px] text-slate-600">{{ u.department || '—' }}</td>
            <td class="px-4 py-4">
              <span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                :class="u.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'">
                {{ u.status === 'active' ? '● Active' : '○ Inactive' }}
              </span>
            </td>
            <td class="px-6 py-4">
              <div class="flex items-center justify-end gap-1.5">
                <button
                  class="px-3 py-1.5 text-[12px] font-medium rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600 transition-colors"
                  @click="openEdit(u)"
                >Edit</button>
                <button
                  v-if="u.id !== currentUser?.id"
                  class="px-3 py-1.5 text-[12px] font-medium rounded-lg border transition-colors"
                  :class="u.status === 'active'
                    ? 'border-slate-200 text-slate-500 hover:border-red-300 hover:text-red-600'
                    : 'border-slate-200 text-slate-500 hover:border-emerald-300 hover:text-emerald-600'"
                  @click="toggleStatus(u)"
                >{{ u.status === 'active' ? 'Deactivate' : 'Activate' }}</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ── INVITE MODAL ── -->
    <QmsModal v-model="showInvite" title="Invite New User" :max-width="460">
      <div class="space-y-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Full Name *</label>
          <input v-model="invite.full_name" class="qms-input" placeholder="Jane Smith" />
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Email *</label>
          <input v-model="invite.email" type="email" class="qms-input" placeholder="jane@company.com" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Role *</label>
            <select v-model="invite.role" class="qms-input">
              <option value="">Select role</option>
              <option v-for="r in roleList" :key="r.name" :value="r.name">{{ r.label }}</option>
            </select>
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Department</label>
            <input v-model="invite.department" class="qms-input" placeholder="QA Lab" />
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Temporary Password *</label>
          <input v-model="invite.password" type="text" class="qms-input font-mono" placeholder="Min 8 characters" />
        </div>
        <div v-if="inviteError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ inviteError }}</div>
        <div v-if="inviteSuccess" class="flex items-center gap-2 text-emerald-700 bg-emerald-50 px-3 py-2.5 rounded-lg border border-emerald-200 text-[12.5px] font-medium">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          User created! They can sign in with the provided credentials.
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showInvite = false; resetInvite()">Cancel</button>
        <button
          class="btn-primary"
          :disabled="creatingUser || !invite.full_name || !invite.email || !invite.role || !invite.password"
          @click="createUser"
        >
          <div v-if="creatingUser" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
          <span v-else>Create User</span>
        </button>
      </template>
    </QmsModal>

    <!-- ── EDIT MODAL ── -->
    <QmsModal v-if="editUser" v-model="showEditModal" title="Edit User" :max-width="460">
      <div class="space-y-4">
        <div class="flex items-center gap-3 p-3.5 bg-slate-50 rounded-xl">
          <div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shrink-0"
            :style="{ background: avatarColor(editUser.full_name) }">
            {{ (editUser.initials || editUser.full_name?.slice(0,2) || '??').toUpperCase() }}
          </div>
          <div>
            <div class="text-[14px] font-semibold text-slate-800">{{ editUser.full_name }}</div>
            <div class="text-[12px] text-slate-400">{{ editUser.email }}</div>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Full Name</label>
            <input v-model="editUser.full_name" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Department</label>
            <input v-model="editUser.department" class="qms-input" />
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Role</label>
          <select v-model="editUser.role" class="qms-input" :disabled="editUser.id === currentUser?.id">
            <option v-for="r in roleList" :key="r.name" :value="r.name">{{ r.label }}</option>
          </select>
          <p v-if="editUser.id === currentUser?.id" class="text-[11.5px] text-slate-400 mt-1">You cannot change your own role</p>
        </div>
        <div v-if="editSuccess" class="text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg text-[12.5px] border border-emerald-200">Updated successfully</div>
        <div v-if="editError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ editError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showEditModal = false; editUser = null">Cancel</button>
        <button class="btn-primary" :disabled="savingEdit" @click="saveEdit">
          <div v-if="savingEdit" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
          <span v-else>Save Changes</span>
        </button>
      </template>
    </QmsModal>
  </div>
</template>

<script setup lang="ts">
import { ROLE_META } from '~/composables/useAuth'

useHead({ title: 'User Management — QMS Pro' })
definePageMeta({ middleware: ['auth', 'role'] })

const supabase   = useSupabaseClient() as any
const auth       = useAuth()
const currentUser = auth.currentUser

const loading     = ref(false)
const users       = ref<any[]>([])
const search      = ref('')
const filterRole  = ref('')
const filterStatus = ref('')

const showInvite   = ref(false)
const showEditModal = ref(false)
const editUser     = ref<any>(null)
const creatingUser = ref(false)
const inviteSuccess = ref(false)
const inviteError  = ref('')
const savingEdit   = ref(false)
const editSuccess  = ref(false)
const editError    = ref('')

const invite = reactive({ full_name: '', email: '', role: '', department: '', password: '' })

const roleList = Object.entries(ROLE_META).map(([name, meta]) => ({ name, label: meta.label }))

function roleLabel(role: string) {
  return ROLE_META[role]?.label ?? role
}

function roleBadgeColor(role: string) {
  const map: Record<string, string> = {
    qm_manager: 'bg-navy',
    admin:      'bg-purple-600',
    qa:         'bg-blue-600',
    qc:         'bg-emerald-600',
    compliance: 'bg-amber-500',
    employee:   'bg-slate-500',
  }
  return map[role] ?? 'bg-slate-500'
}

const filtered = computed(() => {
  let list = users.value
  if (search.value) {
    const q = search.value.toLowerCase()
    list = list.filter((u: any) => u.full_name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q))
  }
  if (filterRole.value)   list = list.filter((u: any) => u.role === filterRole.value)
  if (filterStatus.value) list = list.filter((u: any) => u.status === filterStatus.value)
  return list
})

const userStats = computed(() => {
  const all = users.value
  return [
    { label: 'Total Users',  value: all.length,                                              color: 'text-slate-800' },
    { label: 'Active',       value: all.filter((u: any) => u.status === 'active').length,    color: 'text-emerald-600' },
    { label: 'Inactive',     value: all.filter((u: any) => u.status === 'inactive').length,  color: 'text-slate-400' },
    { label: 'Managers',     value: all.filter((u: any) => u.role === 'qm_manager').length,  color: 'text-navy' },
    { label: 'Roles in Use', value: new Set(all.map((u: any) => u.role)).size,               color: 'text-blue-600' },
  ]
})

async function loadUsers() {
  loading.value = true
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, department, status, initials, email, created_at')
    .order('created_at', { ascending: false })
  if (error) console.error(error.message)
  users.value = data ?? []
  loading.value = false
}

async function createUser() {
  creatingUser.value = true; inviteError.value = ''; inviteSuccess.value = false
  try {
    const { data, error } = await supabase.auth.signUp({
      email: invite.email,
      password: invite.password,
      options: {
        data: { full_name: invite.full_name, role: invite.role },
      },
    })
    if (error) throw error
    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: invite.full_name,
        role: invite.role,
        department: invite.department || null,
        status: 'active',
        initials: invite.full_name.slice(0, 2).toUpperCase(),
        email: invite.email,
      })
    }
    inviteSuccess.value = true
    await loadUsers()
    setTimeout(() => { resetInvite(); showInvite.value = false }, 2500)
  } catch (e: any) {
    inviteError.value = e.message
  } finally {
    creatingUser.value = false
  }
}

function resetInvite() {
  Object.assign(invite, { full_name: '', email: '', role: '', department: '', password: '' })
  inviteError.value = ''; inviteSuccess.value = false
}

function openEdit(u: any) {
  editUser.value = { ...u }
  editSuccess.value = false; editError.value = ''
  showEditModal.value = true
}

async function saveEdit() {
  if (!editUser.value) return
  savingEdit.value = true; editError.value = ''; editSuccess.value = false
  try {
    const { error } = await supabase.from('profiles').update({
      full_name:  editUser.value.full_name,
      role:       editUser.value.role,
      department: editUser.value.department,
    }).eq('id', editUser.value.id)
    if (error) throw error
    editSuccess.value = true
    await loadUsers()
    setTimeout(() => { showEditModal.value = false; editUser.value = null }, 1200)
  } catch (e: any) {
    editError.value = e.message
  } finally {
    savingEdit.value = false
  }
}

async function toggleStatus(u: any) {
  const newStatus = u.status === 'active' ? 'inactive' : 'active'
  await supabase.from('profiles').update({ status: newStatus }).eq('id', u.id)
  u.status = newStatus
}

function avatarColor(name: string) {
  const colors = ['#1e2a4a','#10b981','#3b82f6','#8b5cf6','#f59e0b','#ef4444','#06b6d4']
  let hash = 0
  for (const c of (name ?? '')) hash = c.charCodeAt(0) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
}

onMounted(loadUsers)
</script>