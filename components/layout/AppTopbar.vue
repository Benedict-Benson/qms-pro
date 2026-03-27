<template>
  <header
    class="fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between px-5"
    style="background: #1e2a4a; border-bottom: 1px solid rgba(255,255,255,0.08);"
  >
    <!-- Brand -->
    <div class="flex items-center gap-2.5 w-[220px] shrink-0">
      <div class="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
        <svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
      </div>
      <span class="text-white font-semibold text-[15px]">QMS Pro</span>
    </div>

    <!-- Search -->
    <div class="flex-1 max-w-md mx-6">
      <div class="relative">
        <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#b8a882]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
        </svg>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search batches, NCs, CAPAs, audits..."
          class="w-full pl-8 pr-3 py-1.5 text-[13px] rounded-lg outline-none"
          style="background: #fef9ee; border: 1.5px solid #f5d98a; color: #92836a;"
          @focus="showSearch = true"
          @keydown.enter="submitSearch"
          @keydown.escape="showSearch = false"
        />
        <!-- Live search dropdown -->
        <div
          v-if="showSearch && (searchQuery.length >= 2 || recentSearches.length)"
          class="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden"
          style="max-height: 420px; overflow-y: auto; z-index: 60;"
        >
          <div v-if="searching" class="px-4 py-3 text-[12.5px] text-slate-400 flex items-center gap-2">
            <div class="w-3 h-3 border-2 border-slate-300 border-t-blue-500 rounded-full animate-spin" />
            Searching…
          </div>
          <template v-else-if="searchResults.length">
            <div v-for="group in groupedResults" :key="group.module">
              <div class="px-3 py-1.5 text-[10.5px] font-bold text-slate-400 uppercase tracking-wide bg-slate-50 border-b border-slate-100">{{ group.label }}</div>
              <button
                v-for="r in group.items" :key="r.id"
                class="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-blue-50 transition-colors text-left"
                @click="goToResult(r)"
              >
                <span class="w-6 h-6 rounded-md flex items-center justify-center text-[9px] font-bold text-white shrink-0" :class="r.color">{{ r.badge }}</span>
                <div class="flex-1 min-w-0">
                  <div class="text-[13px] font-medium text-slate-800 truncate">{{ r.title }}</div>
                  <div class="text-[11.5px] text-slate-400 truncate">{{ r.meta }}</div>
                </div>
                <svg class="w-3.5 h-3.5 text-slate-300 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
              </button>
            </div>
          </template>
          <div v-else-if="searchQuery.length >= 2 && !searching" class="px-4 py-4 text-center text-[12.5px] text-slate-400">
            No results for "{{ searchQuery }}"
          </div>
          <template v-else-if="!searchQuery && recentSearches.length">
            <div class="px-3 py-1.5 text-[10.5px] font-bold text-slate-400 uppercase tracking-wide bg-slate-50 border-b border-slate-100">Recent</div>
            <button
              v-for="s in recentSearches" :key="s"
              class="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors text-left"
              @click="searchQuery = s; doSearch(s)"
            >
              <svg class="w-3.5 h-3.5 text-slate-300 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <span class="text-[13px] text-slate-600">{{ s }}</span>
            </button>
          </template>
        </div>
      </div>
    </div>

    <!-- Right side -->
    <div class="flex items-center gap-2">

      <!-- Facility selector -->
      <div class="relative">
        <button
          class="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] select-none"
          style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: rgba(255,255,255,0.85);"
          @click="togglePanel('facility')"
        >
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
          <span class="max-w-[140px] truncate">{{ currentFacility?.name ?? 'All Facilities' }}</span>
          <svg class="w-3 h-3 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <div v-if="showFacility" class="absolute top-full right-0 mt-1.5 bg-white rounded-xl shadow-xl border border-slate-200 py-1 min-w-[200px]" style="z-index: 60;">
          <button class="w-full flex items-center gap-2 px-4 py-2.5 text-[13px] hover:bg-slate-50 text-left" :class="!currentFacility ? 'font-semibold text-blue-600' : 'text-slate-700'" @click="selectFacility(null)">
            <span class="w-2 h-2 rounded-full shrink-0" :class="!currentFacility ? 'bg-blue-500' : 'bg-slate-200'" />All Facilities
          </button>
          <button v-for="f in facilities" :key="f.id" class="w-full flex items-center gap-2 px-4 py-2.5 text-[13px] hover:bg-slate-50 text-left" :class="currentFacility?.id === f.id ? 'font-semibold text-blue-600' : 'text-slate-700'" @click="selectFacility(f)">
            <span class="w-2 h-2 rounded-full shrink-0" :class="currentFacility?.id === f.id ? 'bg-blue-500' : 'bg-slate-200'" />{{ f.name }}
          </button>
          <div v-if="!facilities.length" class="px-4 py-3 text-[12.5px] text-slate-400 text-center">No facilities found</div>
        </div>
      </div>

      <!-- Notifications -->
      <div class="relative">
        <button class="relative flex items-center justify-center w-8 h-8 rounded-lg" style="color: rgba(255,255,255,0.7);" @click="togglePanel('notif')">
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span v-if="unreadCount > 0" class="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">{{ unreadCount > 9 ? '9+' : unreadCount }}</span>
        </button>

        <div v-if="showNotifPanel" class="absolute top-full right-0 mt-1.5 bg-white rounded-xl shadow-xl border border-slate-200 flex flex-col" style="width: 360px; max-height: 480px; z-index: 60;">
          <div class="flex items-center justify-between px-4 py-3 border-b border-slate-100 shrink-0">
            <div class="flex items-center gap-2">
              <span class="text-[13.5px] font-semibold text-slate-800">Notifications</span>
              <span v-if="unreadCount > 0" class="text-[11px] bg-red-100 text-red-600 font-bold px-1.5 py-0.5 rounded-full">{{ unreadCount }}</span>
            </div>
            <button v-if="unreadCount > 0" class="text-[12px] text-blue-600 hover:underline" @click="markAllRead">Mark all read</button>
          </div>
          <div class="overflow-y-auto flex-1">
            <div v-if="loadingNotifs" class="py-8 text-center text-slate-400 text-[13px]">Loading…</div>
            <div v-else-if="!notifications.length" class="py-10 text-center">
              <svg class="w-8 h-8 mx-auto mb-2 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
              <p class="text-[13px] text-slate-400">All caught up</p>
            </div>
            <div
              v-for="n in notifications.slice(0, 25)" :key="n.id"
              class="flex items-start gap-3 px-4 py-3 border-b border-slate-50 cursor-pointer transition-colors"
              :class="n.is_read ? 'bg-white hover:bg-slate-50' : 'bg-blue-50/40 hover:bg-blue-50'"
              @click="handleNotifClick(n)"
            >
              <div class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-[13px]"
                :class="{ 'bg-red-100': n.type==='critical', 'bg-amber-100': n.type==='warning', 'bg-emerald-100': n.type==='success', 'bg-blue-100': n.type==='info', 'bg-slate-100': !['critical','warning','success','info'].includes(n.type) }">
                {{ notifIcon(n.type) }}
              </div>
              <div class="flex-1 min-w-0">
                <div class="text-[12.5px] font-semibold text-slate-800 leading-snug">{{ n.title }}</div>
                <div class="text-[11.5px] text-slate-500 mt-0.5 leading-snug line-clamp-2">{{ n.message }}</div>
                <div class="text-[10.5px] text-slate-300 mt-1">{{ timeAgo(n.created_at) }}</div>
              </div>
              <div v-if="!n.is_read" class="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-2" />
            </div>
          </div>
          <div class="px-4 py-2.5 border-t border-slate-100 text-center shrink-0">
            <button class="text-[12.5px] text-blue-600 hover:underline font-medium" @click="showNotifPanel = false; navigateTo('/')">View all in dashboard →</button>
          </div>
        </div>
      </div>

      <!-- User menu -->
      <div class="relative">
        <button class="flex items-center gap-2 px-2 py-1 rounded-lg select-none" style="color: rgba(255,255,255,0.85);" @click="togglePanel('user')">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0" :class="roleBadgeColor" style="border: 2px solid rgba(255,255,255,0.2);">{{ userInitials }}</div>
          <div class="hidden sm:block"><div class="text-[13px] font-medium leading-tight">{{ userName }}</div></div>
          <svg class="w-3 h-3 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
        </button>

        <div v-if="showUserMenu" class="absolute top-full right-0 mt-1.5 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 min-w-[220px]" style="z-index: 60;">
          <div class="px-4 py-3 border-b border-slate-100">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold text-white shrink-0" :class="roleBadgeColor">{{ userInitials }}</div>
              <div class="min-w-0">
                <div class="text-[13.5px] font-semibold text-slate-800 truncate">{{ userName }}</div>
                <div class="text-[11.5px] text-slate-400 truncate">{{ currentUser?.email ?? user?.email ?? '' }}</div>
                <span class="inline-block mt-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold text-white" :class="roleBadgeColor">{{ roleLabel }}</span>
              </div>
            </div>
          </div>
          <NuxtLink to="/settings" class="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-slate-700 hover:bg-slate-50 transition-colors" @click="showUserMenu = false">
            <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>My Profile
          </NuxtLink>
          <NuxtLink to="/settings" class="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-slate-700 hover:bg-slate-50 transition-colors" @click="showUserMenu = false">
            <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>Settings
          </NuxtLink>
          <NuxtLink v-if="isAdmin" to="/settings/users" class="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-slate-700 hover:bg-slate-50 transition-colors" @click="showUserMenu = false">
            <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>User Management
          </NuxtLink>
          <div class="border-t border-slate-100 mt-1 pt-1">
            <div class="flex items-center gap-2 px-4 py-2 text-[11.5px] text-slate-400">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
              Role: <span class="font-semibold text-slate-600">{{ roleLabel }}</span>
            </div>
            <button class="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-red-600 hover:bg-red-50 transition-colors w-full" @click="handleSignOut">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Click-outside overlay -->
    <div v-if="showSearch || showNotifPanel || showUserMenu || showFacility" class="fixed inset-0" style="z-index: 55;" @click="closeAll" />
  </header>
</template>

<script setup lang="ts">
import { ROLE_META } from '~/composables/useAuth'

const supabase = useSupabaseClient() as any
const { currentUser, user, userRole, isAdmin, signOut } = useAuth()

// ── Reuse useAutomation — single source of truth for notifications ─────────────
const { notifications, unreadCount, fetchNotifications, markRead, markAllRead } = useAutomation()

const loadingNotifs = ref(false)

async function openNotifPanel() {
  loadingNotifs.value = true
  await fetchNotifications()
  loadingNotifs.value = false
}

async function handleNotifClick(n: any) {
  await markRead(n.id)
  if (n.link) { showNotifPanel.value = false; navigateTo(n.link) }
}

// ── Panel state ───────────────────────────────────────────────────────────────
const showSearch     = ref(false)
const showNotifPanel = ref(false)
const showUserMenu   = ref(false)
const showFacility   = ref(false)

function togglePanel(which: 'notif' | 'user' | 'facility') {
  const wasOpen = { notif: showNotifPanel.value, user: showUserMenu.value, facility: showFacility.value }[which]
  closeAll()
  if (!wasOpen) {
    if (which === 'notif')    { showNotifPanel.value = true; openNotifPanel() }
    if (which === 'user')     showUserMenu.value = true
    if (which === 'facility') showFacility.value = true
  }
}

function closeAll() {
  showSearch.value = showNotifPanel.value = showUserMenu.value = showFacility.value = false
}

// ── Notification helpers ──────────────────────────────────────────────────────
function notifIcon(type: string): string {
  const map: Record<string, string> = { critical: '🔴', warning: '🟡', success: '✅', info: '💬', nc: '⚠️', capa: '📋', equipment: '⚙️', audit: '📅', lab: '🧪' }
  return map[type] ?? '📌'
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

// ── User info ─────────────────────────────────────────────────────────────────
const userName = computed(() => currentUser.value?.full_name || user.value?.email?.split('@')[0] || 'User')
const userInitials = computed(() => userName.value.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2))
const roleLabel = computed(() => ROLE_META[userRole.value ?? '']?.label ?? userRole.value ?? 'User')
const roleBadgeColor = computed(() => {
  const map: Record<string, string> = { qm_manager: 'bg-[#1e2a4a]', admin: 'bg-purple-600', qa: 'bg-blue-600', qc: 'bg-emerald-600', compliance: 'bg-amber-500', employee: 'bg-slate-500' }
  return map[userRole.value ?? ''] ?? 'bg-slate-600'
})

async function handleSignOut() { showUserMenu.value = false; await signOut() }

// ── Facilities ────────────────────────────────────────────────────────────────
const facilities      = ref<any[]>([])
const currentFacility = ref<any>(null)

async function loadFacilities() {
  const { data } = await supabase.from('companies').select('id, name').order('name')
  facilities.value = (data ?? []) as any[]
}

function selectFacility(f: any) {
  currentFacility.value = f
  showFacility.value = false
  useNuxtApp().$emit?.('facility:change', f)
}

// ── Real-time new-notification badge increment ────────────────────────────────
let notifChannel: any = null

function subscribeToNewNotifications() {
  notifChannel = supabase
    .channel('topbar-notif-count')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => {
      unreadCount.value++
    })
    .subscribe()
}

// ── Search ────────────────────────────────────────────────────────────────────
const searchQuery    = ref('')
const searchResults  = ref<any[]>([])
const searching      = ref(false)
const recentSearches = ref<string[]>([])

let searchDebounce: ReturnType<typeof setTimeout> | null = null
watch(searchQuery, (q) => {
  if (searchDebounce) clearTimeout(searchDebounce)
  if (q.length < 2) { searchResults.value = []; return }
  searchDebounce = setTimeout(() => doSearch(q), 300)
})

async function doSearch(q: string) {
  if (q.length < 2) return
  searching.value = true
  searchResults.value = []
  try {
    const t = `%${q}%`
    const [b, n, c, a, s, e] = await Promise.all([
      supabase.from('batches').select('id,product,status,line').or(`id.ilike.${t},product.ilike.${t}`).limit(4),
      supabase.from('non_conformances').select('id,category,severity,status').or(`id.ilike.${t},category.ilike.${t},description.ilike.${t}`).limit(4),
      supabase.from('capa_issues').select('id,title,stage,priority').or(`id.ilike.${t},title.ilike.${t}`).limit(4),
      supabase.from('audits').select('id,title,type,status').or(`id.ilike.${t},title.ilike.${t}`).limit(3),
      supabase.from('suppliers').select('id,name,status,quality_score').ilike('name', t).limit(3),
      supabase.from('equipment').select('id,name,status,location').or(`id.ilike.${t},name.ilike.${t}`).limit(3),
    ])
    searchResults.value = [
      ...(b.data ?? []).map((x: any) => ({ id: x.id, module: 'batches',   title: `${x.id} — ${x.product}`,        meta: `Line ${x.line ?? '—'} · ${x.status}`,            badge: 'BT', color: 'bg-blue-600',   path: '/production' })),
      ...(n.data ?? []).map((x: any) => ({ id: x.id, module: 'ncs',       title: `${x.id} — ${x.category}`,       meta: `${x.severity} severity · ${x.status}`,          badge: 'NC', color: 'bg-red-500',    path: '/non-conformance' })),
      ...(c.data ?? []).map((x: any) => ({ id: x.id, module: 'capas',     title: `${x.id} — ${x.title ?? 'CAPA'}`,meta: `Stage: ${x.stage} · ${x.priority}`,             badge: 'CA', color: 'bg-purple-600', path: '/capa' })),
      ...(a.data ?? []).map((x: any) => ({ id: x.id, module: 'audits',    title: x.title,                          meta: `${x.type} · ${x.status}`,                       badge: 'AU', color: 'bg-amber-500',  path: '/audits' })),
      ...(s.data ?? []).map((x: any) => ({ id: x.id, module: 'suppliers', title: x.name,                           meta: `Quality: ${x.quality_score ?? '—'}% · ${x.status}`, badge: 'SP', color: 'bg-teal-600',  path: '/suppliers' })),
      ...(e.data ?? []).map((x: any) => ({ id: x.id, module: 'equipment', title: x.name,                           meta: `${x.location ?? '—'} · ${x.status}`,            badge: 'EQ', color: 'bg-slate-600',  path: '/equipment' })),
    ]
  } finally { searching.value = false }
}

const MODULE_LABELS: Record<string, string> = { batches: 'Batches', ncs: 'Non-Conformances', capas: 'CAPA Issues', audits: 'Audits', suppliers: 'Suppliers', equipment: 'Equipment' }

const groupedResults = computed(() => {
  const g: Record<string, any[]> = {}
  searchResults.value.forEach(r => { if (!g[r.module]) g[r.module] = []; g[r.module].push(r) })
  return Object.entries(g).map(([module, items]) => ({ module, label: MODULE_LABELS[module] ?? module, items }))
})

function saveRecent(q: string) {
  const updated = [q, ...recentSearches.value.filter(s => s !== q)].slice(0, 5)
  recentSearches.value = updated
  try { localStorage.setItem('qms_recent_searches', JSON.stringify(updated)) } catch {}
}

function goToResult(r: any) {
  saveRecent(searchQuery.value)
  showSearch.value = false; searchQuery.value = ''
  navigateTo(r.path)
}

function submitSearch() {
  if (searchQuery.value.trim()) { saveRecent(searchQuery.value); showSearch.value = false }
}

// ── Lifecycle ─────────────────────────────────────────────────────────────────
onMounted(async () => {
  await loadFacilities()
  subscribeToNewNotifications()
  // Get initial unread count without loading the full list yet
  const { count } = await supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('is_read', false)
  unreadCount.value = count ?? 0
  try { recentSearches.value = JSON.parse(localStorage.getItem('qms_recent_searches') ?? '[]').slice(0, 5) } catch {}
})

onUnmounted(() => { if (notifChannel) supabase.removeChannel(notifChannel) })
</script>