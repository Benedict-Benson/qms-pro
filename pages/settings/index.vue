<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Settings</h1>
        <p class="page-subtitle">Organisation configuration, users, permissions, and audit trail</p>
      </div>
    </div>

    <!-- Tab nav -->
    <div class="flex gap-1 p-1 bg-slate-100 rounded-xl mb-6 w-fit flex-wrap">
      <button v-for="t in tabs" :key="t.value"
        class="px-4 py-2 rounded-lg text-[13px] font-medium transition-all"
        :class="tab === t.value ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
        @click="tab = t.value">
        {{ t.label }}
      </button>
    </div>

    <!-- ══════════════════════════════════════
         TAB 1 — GENERAL / ORGANISATION
    ══════════════════════════════════════ -->
    <div v-if="tab === 'general'">
      <div class="grid grid-cols-2 gap-5">
        <div class="card space-y-0">
          <h3 class="text-[14px] font-semibold text-slate-700 mb-4 pb-3 border-b border-slate-100">Organisation Details</h3>
          <div v-for="field in orgFields" :key="field.key" class="flex items-center justify-between py-3 border-b border-slate-50 last:border-0">
            <div>
              <div class="text-[13.5px] font-medium text-slate-700">{{ field.label }}</div>
              <div class="text-[12px] text-slate-400 mt-0.5">{{ field.desc }}</div>
            </div>
            <component :is="field.type === 'select' ? 'select' : 'input'"
              v-model="orgForm[field.key]"
              class="qms-input w-[210px] text-[13px]"
              :placeholder="field.placeholder">
              <template v-if="field.type === 'select'">
                <option v-for="o in field.options" :key="o.value" :value="o.value">{{ o.label }}</option>
              </template>
            </component>
          </div>
          <div class="pt-4 flex justify-end gap-2">
            <button class="btn-outline text-[13px]" @click="loadSettings">Reset</button>
            <button class="btn-primary text-[13px]" :disabled="savingOrg" @click="saveOrgSettings">
              {{ savingOrg ? 'Saving...' : 'Save Changes' }}
            </button>
          </div>
          <div v-if="orgSaved" class="text-[12.5px] text-emerald-600 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200 mt-2">
            ✓ Settings saved successfully
          </div>
        </div>

        <div class="space-y-5">
          <!-- Notification Preferences -->
          <div class="card">
            <h3 class="text-[14px] font-semibold text-slate-700 mb-4 pb-3 border-b border-slate-100">Notification Preferences</h3>
            <div class="space-y-0">
              <div v-for="notif in notifPrefs" :key="notif.key" class="flex items-center justify-between py-3 border-b border-slate-50 last:border-0">
                <div>
                  <div class="text-[13px] font-medium text-slate-700">{{ notif.label }}</div>
                  <div class="text-[12px] text-slate-400 mt-0.5">{{ notif.desc }}</div>
                </div>
                <div class="flex items-center gap-2">
                  <select v-model="notif.channel" class="qms-select text-[12px] w-24" @change="saveNotifPref(notif)">
                    <option value="email">Email</option>
                    <option value="inapp">In-app</option>
                    <option value="both">Both</option>
                  </select>
                  <button @click="notif.enabled = !notif.enabled; saveNotifPref(notif)"
                    class="w-11 h-6 rounded-full relative transition-colors shrink-0"
                    :class="notif.enabled ? 'bg-blue-600' : 'bg-slate-200'">
                    <span class="absolute top-[3px] w-[18px] h-[18px] bg-white rounded-full shadow transition-all"
                      :class="notif.enabled ? 'left-[23px]' : 'left-[3px]'"></span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Integrations -->
          <div class="card">
            <h3 class="text-[14px] font-semibold text-slate-700 mb-4 pb-3 border-b border-slate-100">Integrations</h3>
            <div v-for="intg in integrations" :key="intg.label" class="flex items-center justify-between py-3 border-b border-slate-50 last:border-0">
              <div>
                <div class="text-[13px] font-medium text-slate-700">{{ intg.label }}</div>
                <div class="text-[12px] text-slate-400 mt-0.5">{{ intg.desc }}</div>
              </div>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                :class="intg.connected ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'">
                <span class="w-1.5 h-1.5 rounded-full" :class="intg.connected ? 'bg-emerald-500' : 'bg-slate-400'"></span>
                {{ intg.connected ? 'Connected' : 'Not Connected' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ══════════════════════════════════════
         TAB 2 — USERS
    ══════════════════════════════════════ -->
    <div v-else-if="tab === 'users'">
      <!-- Stats -->
      <div class="grid grid-cols-5 gap-3 mb-5">
        <div v-for="s in userStats" :key="s.label" class="card py-4 text-center">
          <div class="text-[24px] font-bold" :class="s.color">{{ s.value }}</div>
          <div class="text-[11.5px] text-slate-500 mt-0.5">{{ s.label }}</div>
        </div>
      </div>

      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <div class="flex gap-2">
            <div class="relative">
              <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <input v-model="userSearch" class="qms-input pl-8 w-52 text-[13px]" placeholder="Search users..." />
            </div>
            <select v-model="userFilterRole" class="qms-select text-[13px]">
              <option value="">All roles</option>
              <option v-for="r in roleList" :key="r.name" :value="r.name">{{ r.label }}</option>
            </select>
            <select v-model="userFilterStatus" class="qms-select text-[13px]">
              <option value="">All status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button class="btn-primary text-[13px]" @click="openInvite">+ Invite User</button>
        </div>

        <div v-if="loadingUsers" class="py-10 text-center text-slate-400 text-[13px]">Loading users...</div>
        <table v-else class="qms-table">
          <thead><tr>
            <th>User</th><th>Role</th><th>Department</th><th>Status</th><th>Last Login</th><th class="text-right">Actions</th>
          </tr></thead>
          <tbody>
            <tr v-for="u in filteredUsers" :key="u.id" :class="u.status === 'inactive' ? 'opacity-60' : ''">
              <td>
                <div class="flex items-center gap-2.5">
                  <div class="w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0"
                    :style="{ background: avatarColor(u.full_name) }">
                    {{ (u.initials || u.full_name?.slice(0,2) || '?').toUpperCase() }}
                  </div>
                  <div>
                    <div class="text-[13px] font-semibold text-slate-800">{{ u.full_name || 'Unnamed' }}</div>
                    <div class="text-[11.5px] text-slate-400">{{ u.email || '—' }}</div>
                  </div>
                </div>
              </td>
              <td>
                <span class="px-2 py-0.5 rounded-full text-[11.5px] font-semibold text-white"
                  :class="roleBadgeColor(u.role)">
                  {{ roleLabel(u.role) }}
                </span>
              </td>
              <td class="text-[13px] text-slate-600">{{ u.department || '—' }}</td>
              <td>
                <span class="px-2 py-0.5 rounded-full text-[11.5px] font-semibold"
                  :class="u.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'">
                  {{ u.status === 'active' ? '● Active' : '○ Inactive' }}
                </span>
              </td>
              <td class="text-[12px] text-slate-400">{{ u.last_login ? new Date(u.last_login).toLocaleDateString() : 'Never' }}</td>
              <td class="text-right">
                <div class="flex gap-1.5 justify-end">
                  <button class="px-2.5 py-1 text-[12px] rounded-lg border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600"
                    @click="openEditUser(u)">Edit</button>
                  <button v-if="u.id !== currentUser?.id"
                    class="px-2.5 py-1 text-[12px] rounded-lg border transition-colors"
                    :class="u.status === 'active' ? 'border-slate-200 text-slate-500 hover:border-red-300 hover:text-red-500' : 'border-slate-200 text-slate-500 hover:border-emerald-300 hover:text-emerald-600'"
                    @click="toggleUserStatus(u)">
                    {{ u.status === 'active' ? 'Deactivate' : 'Activate' }}
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!filteredUsers.length">
              <td colspan="6" class="text-center py-8 text-slate-400">No users found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ══════════════════════════════════════
         TAB 3 — ROLES & PERMISSIONS
    ══════════════════════════════════════ -->
    <div v-else-if="tab === 'roles'">
      <div class="grid grid-cols-2 gap-5">
        <!-- Role cards -->
        <div class="space-y-3">
          <div v-for="(meta, roleName) in ROLE_META" :key="roleName"
            class="card cursor-pointer border-2 transition-all"
            :class="selectedRole === roleName ? 'border-blue-400 bg-blue-50/30' : 'border-transparent hover:border-slate-200'"
            @click="selectedRole = roleName">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <span class="px-2.5 py-1 rounded-full text-[11.5px] font-semibold" :class="meta.color">
                  {{ meta.label }}
                </span>
                <span class="text-[12px] text-slate-400">
                  {{ users.filter(u => u.role === roleName).length }} user{{ users.filter(u => u.role === roleName).length !== 1 ? 's' : '' }}
                </span>
              </div>
              <svg class="w-4 h-4 text-slate-300" :class="selectedRole === roleName ? 'text-blue-500' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
            </div>
            <div class="mt-2 text-[12px] text-slate-500">
              Access to: {{ (ROLE_MODULES[roleName] || []).slice(0,4).map(m => m.replace('_',' ')).join(', ') }}{{ (ROLE_MODULES[roleName]?.length || 0) > 4 ? ` +${(ROLE_MODULES[roleName]?.length||0)-4} more` : '' }}
            </div>
          </div>
        </div>

        <!-- Module access matrix for selected role -->
        <div class="card">
          <h3 class="text-[14px] font-semibold text-slate-700 mb-1">
            Module Access —
            <span :class="ROLE_META[selectedRole]?.color" class="px-2 py-0.5 rounded-full text-[12px] ml-1">
              {{ ROLE_META[selectedRole]?.label }}
            </span>
          </h3>
          <p class="text-[12px] text-slate-400 mb-4">Read-only view. Module access is defined in code per role.</p>
          <div class="space-y-1.5">
            <div v-for="mod in allModules" :key="mod.key"
              class="flex items-center justify-between py-2 px-3 rounded-lg"
              :class="(ROLE_MODULES[selectedRole]||[]).includes(mod.key) ? 'bg-emerald-50 border border-emerald-100' : 'bg-slate-50 border border-slate-100'">
              <span class="text-[13px] font-medium capitalize"
                :class="(ROLE_MODULES[selectedRole]||[]).includes(mod.key) ? 'text-slate-700' : 'text-slate-400'">
                {{ mod.label }}
              </span>
              <span v-if="(ROLE_MODULES[selectedRole]||[]).includes(mod.key)"
                class="text-[11.5px] font-semibold text-emerald-600">✓ Access</span>
              <span v-else class="text-[11.5px] text-slate-300">— No access</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ══════════════════════════════════════
         TAB 4 — AUDIT LOG
    ══════════════════════════════════════ -->
    <div v-else-if="tab === 'audit'">
      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-[14px] font-semibold text-slate-700">System Audit Trail</h3>
          <div class="flex gap-2">
            <select v-model="auditFilterModule" class="qms-select text-[13px]" @change="loadAuditLog">
              <option value="">All modules</option>
              <option value="settings">Settings</option>
              <option value="users">Users</option>
              <option value="capa">CAPA</option>
              <option value="quality_control">Quality Control</option>
              <option value="non_conformance">Non-Conformance</option>
            </select>
            <button class="btn-outline text-[12.5px]" @click="exportAuditCSV">Export CSV</button>
          </div>
        </div>

        <div v-if="loadingAudit" class="py-10 text-center text-slate-400 text-[13px]">Loading audit log...</div>
        <div v-else-if="!auditLog.length" class="py-10 text-center text-slate-400 text-[13px]">No audit entries yet.</div>
        <div v-else class="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
          <div v-for="entry in auditLog" :key="entry.id"
            class="flex items-start gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50/60">
            <div class="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
              :style="{ background: avatarColor(entry.actor_name || 'SYS') }">
              {{ (entry.actor_name || 'SYS').slice(0,2).toUpperCase() }}
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-[13px] font-semibold text-slate-800">{{ entry.actor_name || 'System' }}</span>
                <span class="text-[11.5px] px-2 py-0.5 rounded-full font-medium"
                  :class="auditActionColor(entry.action)">
                  {{ entry.action }}
                </span>
                <span v-if="entry.module" class="text-[11px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">{{ entry.module }}</span>
              </div>
              <p v-if="entry.detail" class="text-[12px] text-slate-500 mt-0.5 truncate">{{ entry.detail }}</p>
            </div>
            <span class="text-[11px] text-slate-400 shrink-0">{{ formatAuditTime(entry.created_at) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ══════════════════════════════════════
         TAB 5 — MY PROFILE
    ══════════════════════════════════════ -->
    <div v-else-if="tab === 'profile'">
      <div class="grid grid-cols-2 gap-5">
        <div class="card">
          <div class="flex items-center gap-4 mb-5 pb-4 border-b border-slate-100">
            <div class="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-[20px] font-bold"
              :style="{ background: avatarColor(currentUser?.full_name || '') }">
              {{ (currentUser?.initials || currentUser?.full_name?.slice(0,2) || '?').toUpperCase() }}
            </div>
            <div>
              <div class="text-[16px] font-bold text-slate-800">{{ currentUser?.full_name || 'Unknown' }}</div>
              <div class="text-[12.5px] text-slate-400">{{ currentUser?.email }}</div>
              <span class="mt-1 inline-flex px-2 py-0.5 rounded-full text-[11.5px] font-semibold"
                :class="ROLE_META[currentUser?.role]?.color || 'bg-slate-100 text-slate-600'">
                {{ ROLE_META[currentUser?.role]?.label || currentUser?.role }}
              </span>
            </div>
          </div>

          <h3 class="text-[13px] font-semibold text-slate-600 mb-3">Edit Profile</h3>
          <div class="space-y-3">
            <div>
              <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Full Name</label>
              <input v-model="profileForm.full_name" class="qms-input" />
            </div>
            <div>
              <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Department</label>
              <input v-model="profileForm.department" class="qms-input" placeholder="e.g. QA Laboratory" />
            </div>
            <div>
              <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Phone</label>
              <input v-model="profileForm.phone" class="qms-input" placeholder="+254 700 000 000" />
            </div>
          </div>
          <div class="pt-4 flex justify-end gap-2">
            <button class="btn-primary text-[13px]" :disabled="savingProfile" @click="saveProfile">
              {{ savingProfile ? 'Saving...' : 'Save Profile' }}
            </button>
          </div>
          <div v-if="profileSaved" class="mt-2 text-[12.5px] text-emerald-600 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">✓ Profile updated</div>
          <div v-if="profileError" class="mt-2 text-[12.5px] text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ profileError }}</div>
        </div>

        <div class="card">
          <h3 class="text-[13px] font-semibold text-slate-700 mb-4 pb-3 border-b border-slate-100">Security</h3>
          <div class="space-y-3">
            <div>
              <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">New Password</label>
              <input v-model="pwForm.password" type="password" class="qms-input" placeholder="Min 8 characters" />
            </div>
            <div>
              <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Confirm Password</label>
              <input v-model="pwForm.confirm" type="password" class="qms-input" placeholder="Repeat password" />
            </div>
            <div v-if="pwError" class="text-[12.5px] text-red-600 bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ pwError }}</div>
            <div v-if="pwSaved" class="text-[12.5px] text-emerald-600 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">✓ Password updated</div>
            <button class="btn-primary text-[13px] w-full" :disabled="savingPw" @click="changePassword">
              {{ savingPw ? 'Updating...' : 'Change Password' }}
            </button>
          </div>

          <div class="mt-6 pt-5 border-t border-slate-100">
            <h3 class="text-[13px] font-semibold text-slate-700 mb-3">Session</h3>
            <div class="flex items-center justify-between py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <div class="text-[13px] font-medium text-slate-700">Current Session</div>
                <div class="text-[12px] text-slate-400">Logged in as {{ currentUser?.full_name }}</div>
              </div>
              <button class="px-3 py-1.5 text-[12.5px] text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
                @click="signOut">Sign Out</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ════ MODAL: INVITE USER ════ -->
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
        <div class="p-3 bg-blue-50 border border-blue-200 rounded-xl text-[12px] text-blue-700">
          The user will be created immediately and can sign in with these credentials. Ask them to change their password on first login.
        </div>
        <div v-if="inviteError" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200">{{ inviteError }}</div>
        <div v-if="inviteSuccess" class="text-emerald-700 bg-emerald-50 px-3 py-2.5 rounded-lg border border-emerald-200 text-[12.5px] font-medium">
          ✓ User created successfully!
        </div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showInvite = false; resetInvite()">Cancel</button>
        <button class="btn-primary" :disabled="creatingUser || !invite.full_name || !invite.email || !invite.role || !invite.password" @click="createUser">
          {{ creatingUser ? 'Creating...' : 'Create User' }}
        </button>
      </template>
    </QmsModal>

    <!-- ════ MODAL: EDIT USER ════ -->
    <QmsModal v-if="editUserData" v-model="showEditUser" title="Edit User" :max-width="460">
      <div class="space-y-4">
        <div class="flex items-center gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
          <div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shrink-0"
            :style="{ background: avatarColor(editUserData.full_name) }">
            {{ (editUserData.initials || editUserData.full_name?.slice(0,2) || '?').toUpperCase() }}
          </div>
          <div>
            <div class="text-[14px] font-semibold text-slate-800">{{ editUserData.full_name }}</div>
            <div class="text-[12px] text-slate-400">{{ editUserData.email }}</div>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Full Name</label>
            <input v-model="editUserData.full_name" class="qms-input" />
          </div>
          <div>
            <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Department</label>
            <input v-model="editUserData.department" class="qms-input" />
          </div>
        </div>
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Role</label>
          <select v-model="editUserData.role" class="qms-input" :disabled="editUserData.id === currentUser?.id">
            <option v-for="r in roleList" :key="r.name" :value="r.name">{{ r.label }}</option>
          </select>
          <p v-if="editUserData.id === currentUser?.id" class="text-[11.5px] text-slate-400 mt-1">You cannot change your own role</p>
        </div>
        <div v-if="editUserSuccess" class="text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg text-[12.5px] border border-emerald-200">✓ Updated successfully</div>
        <div v-if="editUserError" class="text-red-600 bg-red-50 px-3 py-2 rounded-lg text-[12.5px] border border-red-200">{{ editUserError }}</div>
      </div>
      <template #footer>
        <button class="btn-outline" @click="showEditUser = false">Cancel</button>
        <button class="btn-primary" :disabled="savingEditUser" @click="saveEditUser">
          {{ savingEditUser ? 'Saving...' : 'Save Changes' }}
        </button>
      </template>
    </QmsModal>

    <!-- Toast -->
    <div v-if="toast.show"
      class="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-[13px] font-medium"
      :class="toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'">
      {{ toast.message }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ROLE_META, ROLE_MODULES } from '~/composables/useAuth'

useHead({ title: 'Settings — QMS Pro' })

const supabase    = useSupabaseClient() as any
const auth        = useAuth()
const currentUser = auth.currentUser

// ─── TABS ─────────────────────────────────────────────────────
const tab = ref('general')
const tabs = [
  { label: 'General',       value: 'general'  },
  { label: 'Users',         value: 'users'    },
  { label: 'Roles',         value: 'roles'    },
  { label: 'Audit Log',     value: 'audit'    },
  { label: 'My Profile',    value: 'profile'  },
]

// ─── TOAST ────────────────────────────────────────────────────
const toast = reactive({ show: false, message: '', type: 'success' as 'success'|'error' })
function showToast(msg: string, type: 'success'|'error' = 'success') {
  toast.message = msg; toast.type = type; toast.show = true
  setTimeout(() => { toast.show = false }, 3000)
}

// ─── ROLES HELPERS ────────────────────────────────────────────
const roleList = Object.entries(ROLE_META).map(([name, meta]) => ({ name, label: meta.label }))

function roleLabel(role: string) { return ROLE_META[role]?.label ?? role }

function roleBadgeColor(role: string) {
  const map: Record<string, string> = {
    qm_manager: 'bg-[#1e2a4a]', admin: 'bg-purple-600',
    qa: 'bg-blue-600', qc: 'bg-emerald-600',
    compliance: 'bg-amber-500', employee: 'bg-slate-500',
  }
  return map[role] ?? 'bg-slate-500'
}

function avatarColor(name: string) {
  const colors = ['#1e2a4a','#10b981','#3b82f6','#8b5cf6','#f59e0b','#ef4444','#06b6d4']
  let hash = 0
  for (const c of (name ?? '')) hash = c.charCodeAt(0) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
}

// ─── ALL MODULES (for roles matrix) ───────────────────────────
const allModules = [
  { key: 'dashboard',       label: 'Dashboard'       },
  { key: 'production',      label: 'Production'      },
  { key: 'quality_control', label: 'Quality Control' },
  { key: 'laboratory',      label: 'Laboratory'      },
  { key: 'non_conformance', label: 'Non-Conformance' },
  { key: 'capa',            label: 'CAPA'            },
  { key: 'audits',          label: 'Audits'          },
  { key: 'suppliers',       label: 'Suppliers'       },
  { key: 'equipment',       label: 'Equipment'       },
  { key: 'training',        label: 'Training'        },
  { key: 'documents',       label: 'Documents'       },
  { key: 'analytics',       label: 'Analytics'       },
  { key: 'settings',        label: 'Settings'        },
  { key: 'users',           label: 'User Management' },
]

const selectedRole = ref('qm_manager')

// ─── ORG SETTINGS ─────────────────────────────────────────────
const orgForm    = reactive<Record<string, string>>({})
const savingOrg  = ref(false)
const orgSaved   = ref(false)

const orgFields = [
  { key: 'facility_name', label: 'Facility Name',  desc: 'Primary facility identifier', type: 'input', placeholder: 'Plant A – Main Facility' },
  { key: 'timezone',      label: 'Time Zone',       desc: 'System timezone for reporting', type: 'select',
    options: [
      { value: 'Africa/Nairobi',    label: 'UTC+3 (Nairobi)'  },
      { value: 'UTC',               label: 'UTC+0 (London)'   },
      { value: 'America/New_York',  label: 'UTC-5 (New York)' },
      { value: 'Asia/Dubai',        label: 'UTC+4 (Dubai)'    },
    ]},
  { key: 'date_format',   label: 'Date Format',     desc: 'Display format for dates', type: 'select',
    options: [
      { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
      { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
      { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
    ]},
  { key: 'currency',      label: 'Currency',        desc: 'Default currency symbol', type: 'input', placeholder: 'KSh' },
  { key: 'contact_email', label: 'Contact Email',   desc: 'Facility contact email', type: 'input', placeholder: 'quality@company.com' },
  { key: 'contact_phone', label: 'Contact Phone',   desc: 'Facility contact number', type: 'input', placeholder: '+254 700 000 000' },
  { key: 'address',       label: 'Address',         desc: 'Physical facility address', type: 'input', placeholder: 'Nairobi, Kenya' },
]

async function loadSettings() {
  const { data } = await supabase.from('org_settings').select('key, value')
  if (data) {
    for (const row of data) orgForm[row.key] = row.value ?? ''
  }
}

async function saveOrgSettings() {
  savingOrg.value = true; orgSaved.value = false
  try {
    for (const [key, value] of Object.entries(orgForm)) {
      await supabase.from('org_settings').upsert({
        key, value,
        updated_by: currentUser.value?.full_name,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'key' })
    }
    await logAudit('settings.updated', 'settings', null, 'Organisation settings updated')
    orgSaved.value = true
    setTimeout(() => { orgSaved.value = false }, 3000)
    showToast('Settings saved')
  } finally {
    savingOrg.value = false
  }
}

// ─── NOTIFICATION PREFS ───────────────────────────────────────
const notifPrefs = reactive([
  { key: 'critical_alerts',   label: 'Critical Issue Alerts',   desc: 'Immediate notification for critical NC issues',          enabled: true,  channel: 'email' },
  { key: 'calibration_remind',label: 'Calibration Reminders',   desc: 'Notify 30 days before equipment calibration due',        enabled: true,  channel: 'email' },
  { key: 'audit_prep',        label: 'Audit Prep Reminders',    desc: 'Notify 2 weeks before scheduled audits',                 enabled: true,  channel: 'both'  },
  { key: 'training_expiry',   label: 'Training Expiry Alerts',  desc: 'Alert when certifications expire within 60 days',        enabled: false, channel: 'inapp' },
  { key: 'capa_overdue',      label: 'CAPA Overdue Alerts',     desc: 'Alert when CAPA actions pass due date',                  enabled: true,  channel: 'email' },
  { key: 'nc_created',        label: 'New NC Notifications',    desc: 'Notify when a non-conformance is raised',                enabled: true,  channel: 'inapp' },
])

async function loadNotifPrefs() {
  if (!currentUser.value?.id) return
  const { data } = await supabase
    .from('notification_prefs')
    .select('key, enabled, channel')
    .eq('user_id', currentUser.value.id)
  if (data) {
    for (const row of data) {
      const pref = notifPrefs.find(p => p.key === row.key)
      if (pref) { pref.enabled = row.enabled; pref.channel = row.channel }
    }
  }
}

async function saveNotifPref(pref: any) {
  if (!currentUser.value?.id) return
  await supabase.from('notification_prefs').upsert({
    user_id: currentUser.value.id,
    key:     pref.key,
    enabled: pref.enabled,
    channel: pref.channel,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id,key' })
}

// ─── INTEGRATIONS (static display) ───────────────────────────
const integrations = [
  { label: 'ERP System',      desc: 'SAP S/4HANA integration',            connected: false },
  { label: 'LIMS Integration',desc: 'Laboratory Information Management',  connected: false },
  { label: 'Email Service',   desc: 'Gmail via Anthropic API (active)',    connected: true  },
]

// ─── USERS ────────────────────────────────────────────────────
const loadingUsers   = ref(false)
const users          = ref<any[]>([])
const userSearch     = ref('')
const userFilterRole = ref('')
const userFilterStatus = ref('')

const filteredUsers = computed(() => {
  let list = users.value
  if (userSearch.value) {
    const q = userSearch.value.toLowerCase()
    list = list.filter((u: any) => u.full_name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q))
  }
  if (userFilterRole.value)   list = list.filter((u: any) => u.role === userFilterRole.value)
  if (userFilterStatus.value) list = list.filter((u: any) => u.status === userFilterStatus.value)
  return list
})

const userStats = computed(() => {
  const all = users.value
  return [
    { label: 'Total Users',  value: all.length,                                             color: 'text-slate-800'   },
    { label: 'Active',       value: all.filter((u:any) => u.status === 'active').length,    color: 'text-emerald-600' },
    { label: 'Inactive',     value: all.filter((u:any) => u.status === 'inactive').length,  color: 'text-slate-400'   },
    { label: 'Managers',     value: all.filter((u:any) => u.role === 'qm_manager').length,  color: 'text-blue-600'    },
    { label: 'Roles in Use', value: new Set(all.map((u:any) => u.role)).size,               color: 'text-purple-600'  },
  ]
})

async function loadUsers() {
  loadingUsers.value = true
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, role, department, status, initials, email, last_login, created_at')
    .order('created_at', { ascending: false })
  users.value = data ?? []
  loadingUsers.value = false
}

async function toggleUserStatus(u: any) {
  const newStatus = u.status === 'active' ? 'inactive' : 'active'
  await supabase.from('profiles').update({ status: newStatus }).eq('id', u.id)
  u.status = newStatus
  await logAudit(`user.${newStatus}`, 'users', u.id, `${currentUser.value?.full_name} set ${u.full_name} to ${newStatus}`)
  showToast(`${u.full_name} set to ${newStatus}`)
}

// Invite user
const showInvite    = ref(false)
const creatingUser  = ref(false)
const inviteError   = ref('')
const inviteSuccess = ref(false)
const invite = reactive({ full_name: '', email: '', role: '', department: '', password: '' })

function openInvite() {
  resetInvite(); showInvite.value = true
}

function resetInvite() {
  Object.assign(invite, { full_name: '', email: '', role: '', department: '', password: '' })
  inviteError.value = ''; inviteSuccess.value = false
}

async function createUser() {
  creatingUser.value = true; inviteError.value = ''; inviteSuccess.value = false
  try {
    const { data, error } = await supabase.auth.signUp({
      email: invite.email, password: invite.password,
      options: { data: { full_name: invite.full_name, role: invite.role } },
    })
    if (error) throw error
    if (data.user) {
      await supabase.from('profiles').upsert({
        id:          data.user.id,
        full_name:   invite.full_name,
        role:        invite.role,
        department:  invite.department || null,
        status:      'active',
        initials:    invite.full_name.slice(0,2).toUpperCase(),
        email:       invite.email,
        invited_by:  currentUser.value?.full_name,
        invited_at:  new Date().toISOString(),
      })
      await logAudit('user.created', 'users', data.user.id, `${currentUser.value?.full_name} invited ${invite.full_name} as ${invite.role}`)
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

// Edit user
const showEditUser    = ref(false)
const editUserData    = ref<any>(null)
const savingEditUser  = ref(false)
const editUserSuccess = ref(false)
const editUserError   = ref('')

function openEditUser(u: any) {
  editUserData.value = { ...u }; editUserSuccess.value = false; editUserError.value = ''
  showEditUser.value = true
}

async function saveEditUser() {
  if (!editUserData.value) return
  savingEditUser.value = true; editUserError.value = ''; editUserSuccess.value = false
  try {
    const { error } = await supabase.from('profiles').update({
      full_name:  editUserData.value.full_name,
      role:       editUserData.value.role,
      department: editUserData.value.department,
    }).eq('id', editUserData.value.id)
    if (error) throw error
    await logAudit('user.updated', 'users', editUserData.value.id, `${currentUser.value?.full_name} updated ${editUserData.value.full_name}`)
    editUserSuccess.value = true
    await loadUsers()
    setTimeout(() => { showEditUser.value = false; editUserData.value = null }, 1200)
  } catch (e: any) {
    editUserError.value = e.message
  } finally {
    savingEditUser.value = false
  }
}

// ─── AUDIT LOG ────────────────────────────────────────────────
const loadingAudit    = ref(false)
const auditLog        = ref<any[]>([])
const auditFilterModule = ref('')

async function loadAuditLog() {
  loadingAudit.value = true
  let q = supabase.from('system_audit_log').select('*').order('created_at', { ascending: false }).limit(100)
  if (auditFilterModule.value) q = q.eq('module', auditFilterModule.value)
  const { data } = await q
  auditLog.value = data ?? []
  loadingAudit.value = false
}

async function logAudit(action: string, module: string, targetId: string | null, detail: string) {
  await supabase.from('system_audit_log').insert({
    actor_id:   currentUser.value?.id,
    actor_name: currentUser.value?.full_name || 'System',
    actor_role: currentUser.value?.role,
    action, module,
    target_id: targetId,
    detail,
  })
}

function auditActionColor(action: string) {
  if (action.includes('created') || action.includes('invited')) return 'bg-emerald-100 text-emerald-700'
  if (action.includes('deleted') || action.includes('deactivated') || action.includes('inactive')) return 'bg-red-100 text-red-700'
  if (action.includes('updated') || action.includes('changed')) return 'bg-blue-100 text-blue-700'
  return 'bg-slate-100 text-slate-600'
}

function formatAuditTime(ts: string) {
  const d = new Date(ts)
  const now = new Date()
  const diff = (now.getTime() - d.getTime()) / 1000
  if (diff < 60)   return 'just now'
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`
  return d.toLocaleDateString()
}

function exportAuditCSV() {
  const rows = [
    ['Time', 'Actor', 'Role', 'Action', 'Module', 'Detail'],
    ...auditLog.value.map(e => [
      new Date(e.created_at).toLocaleString(),
      e.actor_name ?? '', e.actor_role ?? '',
      e.action ?? '', e.module ?? '', e.detail ?? '',
    ])
  ]
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = `audit-log-${new Date().toISOString().split('T')[0]}.csv`
  a.click()
}

// ─── MY PROFILE ───────────────────────────────────────────────
const profileForm  = reactive({ full_name: '', department: '', phone: '' })
const savingProfile = ref(false)
const profileSaved  = ref(false)
const profileError  = ref('')

const pwForm    = reactive({ password: '', confirm: '' })
const savingPw  = ref(false)
const pwSaved   = ref(false)
const pwError   = ref('')

function loadProfileForm() {
  profileForm.full_name  = currentUser.value?.full_name  ?? ''
  profileForm.department = currentUser.value?.department ?? ''
  profileForm.phone      = currentUser.value?.phone      ?? ''
}

async function saveProfile() {
  savingProfile.value = true; profileError.value = ''; profileSaved.value = false
  try {
    await auth.updateProfile({
      full_name:  profileForm.full_name,
      department: profileForm.department,
      phone:      profileForm.phone,
    })
    await logAudit('profile.updated', 'settings', currentUser.value?.id, 'Updated own profile')
    profileSaved.value = true
    setTimeout(() => { profileSaved.value = false }, 3000)
  } catch (e: any) {
    profileError.value = e.message
  } finally {
    savingProfile.value = false
  }
}

async function changePassword() {
  pwError.value = ''; pwSaved.value = false
  if (pwForm.password.length < 8) { pwError.value = 'Password must be at least 8 characters.'; return }
  if (pwForm.password !== pwForm.confirm) { pwError.value = 'Passwords do not match.'; return }
  savingPw.value = true
  try {
    const { error } = await supabase.auth.updateUser({ password: pwForm.password })
    if (error) throw error
    pwSaved.value = true
    pwForm.password = ''; pwForm.confirm = ''
    setTimeout(() => { pwSaved.value = false }, 3000)
  } catch (e: any) {
    pwError.value = e.message
  } finally {
    savingPw.value = false
  }
}

function signOut() { auth.signOut() }

// ─── LIFECYCLE ────────────────────────────────────────────────
onMounted(async () => {
  await Promise.all([loadSettings(), loadUsers(), loadNotifPrefs(), loadAuditLog()])
  loadProfileForm()
})

watch(tab, async (val) => {
  if (val === 'audit')  await loadAuditLog()
  if (val === 'users')  await loadUsers()
  if (val === 'profile') loadProfileForm()
})

watch(() => currentUser.value, (val) => {
  if (val) loadProfileForm()
}, { immediate: true })
</script>