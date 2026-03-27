<template>
  <aside class="fixed left-0 top-[56px] h-[calc(100vh-56px)] w-[220px] bg-white border-r border-slate-200 flex flex-col z-30 overflow-y-auto">

    <!-- Role badge -->
    <div class="px-4 pt-4 pb-2">
      <div class="flex items-center gap-2.5 px-3 py-2 bg-slate-50 rounded-xl">
        <div
          class="w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-bold text-white shrink-0"
          :class="roleBadgeColor"
        >
          {{ roleInitial }}
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-[12px] font-semibold text-slate-700 truncate">
            {{ currentUser?.full_name || user?.email?.split('@')[0] || 'User' }}
          </div>
          <div class="text-[10.5px] text-slate-400 capitalize">{{ roleLabel }}</div>
        </div>
      </div>
    </div>

    <!-- Nav -->
    <nav class="flex-1 px-3 py-2 space-y-0.5">

      <template v-if="mainNav.length">
        <p class="text-[10px] font-semibold text-slate-400 uppercase tracking-widest px-3 py-2">Operations</p>
        <NuxtLink
          v-for="item in mainNav"
          :key="item.path"
          :to="item.path"
          class="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors"
          :class="isActive(item.path)
            ? 'bg-[#1e2a4a] text-white'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
        >
          <span class="w-4 h-4 shrink-0 flex items-center" v-html="getIcon(item.icon)" />
          {{ item.label }}
        </NuxtLink>
      </template>

      <template v-if="analyticsNav.length">
        <p class="text-[10px] font-semibold text-slate-400 uppercase tracking-widest px-3 pt-4 pb-2">Reporting</p>
        <NuxtLink
          v-for="item in analyticsNav"
          :key="item.path"
          :to="item.path"
          class="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors"
          :class="isActive(item.path)
            ? 'bg-[#1e2a4a] text-white'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
        >
          <span class="w-4 h-4 shrink-0 flex items-center" v-html="getIcon(item.icon)" />
          {{ item.label }}
        </NuxtLink>
      </template>

      <template v-if="adminNav.length">
        <p class="text-[10px] font-semibold text-slate-400 uppercase tracking-widest px-3 pt-4 pb-2">Administration</p>
        <NuxtLink
          v-for="item in adminNav"
          :key="item.path"
          :to="item.path"
          class="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors"
          :class="isActive(item.path)
            ? 'bg-[#1e2a4a] text-white'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
        >
          <span class="w-4 h-4 shrink-0 flex items-center" v-html="getIcon(item.icon)" />
          {{ item.label }}
        </NuxtLink>
      </template>

    </nav>

    <!-- Sign out -->
    <div class="px-3 py-4 border-t border-slate-100">
      <button
        class="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 w-full transition-colors"
        @click="signOut"
      >
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
          <polyline points="16 17 21 12 16 7"/>
          <line x1="21" y1="12" x2="9" y2="12"/>
        </svg>
        Sign Out
      </button>
    </div>

    <div class="px-4 pb-3 text-[11px] text-slate-300">Version 2.1.0</div>
  </aside>
</template>

<script setup lang="ts">
const route = useRoute()
const { navItems, userRole, currentUser, user, signOut, init, initialized } = useAuth()

// Initialize auth on mount so nav items load correctly
onMounted(async () => {
  if (!initialized.value) await init()
})

const mainModules    = ['dashboard','production','quality_control','laboratory','non_conformance','capa','audits','suppliers','equipment','training','documents']
const analyticsModules = ['analytics']
const adminModules   = ['settings','users']

const mainNav     = computed(() => navItems.value.filter((i: any) => mainModules.includes(i.module)))
const analyticsNav = computed(() => navItems.value.filter((i: any) => analyticsModules.includes(i.module)))
const adminNav    = computed(() => navItems.value.filter((i: any) => adminModules.includes(i.module)))

function isActive(path: string) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

const roleLabel = computed(() => {
  const map: Record<string, string> = {
    qm_manager: 'QM Manager',
    admin:      'Administrator',
    qa:         'QA Analyst',
    qc:         'QC Analyst',
    compliance: 'Compliance',
    employee:   'Employee',
  }
  return map[userRole.value ?? ''] ?? userRole.value ?? 'User'
})

const roleInitial = computed(() => roleLabel.value.slice(0, 2).toUpperCase())

const roleBadgeColor = computed(() => {
  const map: Record<string, string> = {
    qm_manager: 'bg-[#1e2a4a]',
    admin:      'bg-purple-600',
    qa:         'bg-blue-600',
    qc:         'bg-emerald-600',
    compliance: 'bg-amber-500',
    employee:   'bg-slate-500',
  }
  return map[userRole.value ?? ''] ?? 'bg-slate-500'
})

const icons: Record<string, string> = {
  grid:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
  package:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
  shield:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  flask:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M9 3h6m-6 0v6l-4 9a1 1 0 0 0 .9 1.45h12.2A1 1 0 0 0 19 18l-4-9V3"/></svg>`,
  alert:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  tool:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  calendar:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  truck:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
  settings:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/></svg>`,
  book:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  file:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  'bar-chart': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>`,
  cog:         `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  users:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
}

function getIcon(name: string) {
  return icons[name] ?? icons['file']
}
</script>