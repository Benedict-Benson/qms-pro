// composables/useAuth.ts

export type QmsRole = 'qm_manager' | 'admin' | 'qa' | 'qc' | 'compliance' | 'employee'

export const ROLE_HOME: Record<string, string> = {
  qm_manager: '/',
  admin:      '/',
  qa:         '/quality-control',
  qc:         '/quality-control',
  compliance: '/audits',
  employee:   '/portal',
}

export const ROLE_META: Record<string, { label: string; color: string }> = {
  qm_manager: { label: 'QM Manager',   color: 'bg-navy text-white' },
  admin:      { label: 'Administrator', color: 'bg-purple-600 text-white' },
  qa:         { label: 'QA Analyst',    color: 'bg-blue-600 text-white' },
  qc:         { label: 'QC Analyst',    color: 'bg-emerald-600 text-white' },
  compliance: { label: 'Compliance',    color: 'bg-amber-500 text-white' },
  employee:   { label: 'Employee',      color: 'bg-slate-500 text-white' },
}

export const ROLE_MODULES: Record<string, string[]> = {
  qm_manager: ['dashboard','production','quality_control','laboratory','non_conformance','capa','audits','suppliers','equipment','training','documents','analytics','settings','users'],
  admin:      ['dashboard','users','settings','production','quality_control','laboratory','non_conformance','capa','audits','suppliers','equipment','training','documents','analytics'],
  qa:         ['production','quality_control','laboratory','non_conformance','capa','audits','suppliers','equipment','training','documents'],
  qc:         ['production','quality_control','laboratory','non_conformance','capa','audits','suppliers','equipment','training','documents'],
  compliance: ['audits','non_conformance','capa','documents','training'],
  employee:   ['portal'],
}

const _role    = ref<string | null>(null)
const _profile = ref<any>(null)
const _ready   = ref(false)

export function useAuth() {
  const supabase = useSupabaseClient() as any
  const user     = useSupabaseUser()

  async function init() {
    if (_ready.value) return
    if (!user.value) { _ready.value = true; return }
    try {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, role, department, facility, initials, status, email')
        .eq('id', user.value.id)
        .single()
      _profile.value = data
      _role.value    = data?.role ?? 'employee'
    } catch {
      _role.value = 'employee'
    }
    _ready.value = true
  }

  function reset() {
    _role.value    = null
    _profile.value = null
    _ready.value   = false
  }

  function canModule(module: string): boolean {
    if (!_role.value) return false
    return ROLE_MODULES[_role.value]?.includes(module) ?? false
  }

  function can(module: string, _action?: string): boolean {
    return canModule(module)
  }

  async function updateProfile(fields: Record<string, any>) {
    if (!user.value) return
    const { data } = await supabase
      .from('profiles').update(fields).eq('id', user.value.id).select().single()
    if (data) _profile.value = { ..._profile.value, ...data }
  }

  async function signOut() {
    await supabase.auth.signOut()
    reset()
    await navigateTo('/auth/login')
  }

  const userRole     = computed(() => _role.value)
  const userProfile  = computed(() => _profile.value)
  const currentUser  = computed(() => _profile.value)
  const initialized  = computed(() => _ready.value)
  const factoryId    = computed(() => null)

  const isManager     = computed(() => _role.value === 'qm_manager')
  const isAdmin       = computed(() => ['admin','qm_manager'].includes(_role.value ?? ''))
  const isEmployee    = computed(() => _role.value === 'employee')
  const isOperational = computed(() => ['qa','qc','compliance'].includes(_role.value ?? ''))

  const navItems = computed(() => {
    if (!_role.value) return []
    const all = [
      { label: 'Dashboard',       path: '/',                module: 'dashboard',       icon: 'grid' },
      { label: 'Production',      path: '/production',      module: 'production',      icon: 'package' },
      { label: 'Quality Control', path: '/quality-control', module: 'quality_control', icon: 'shield' },
      { label: 'Laboratory',      path: '/laboratory',      module: 'laboratory',      icon: 'flask' },
      { label: 'Non-Conformance', path: '/non-conformance', module: 'non_conformance', icon: 'alert' },
      { label: 'CAPA Management', path: '/capa',            module: 'capa',            icon: 'tool' },
      { label: 'Audits',          path: '/audits',          module: 'audits',          icon: 'calendar' },
      { label: 'Suppliers',       path: '/suppliers',       module: 'suppliers',       icon: 'truck' },
      { label: 'Equipment',       path: '/equipment',       module: 'equipment',       icon: 'settings' },
      { label: 'Training',        path: '/training',        module: 'training',        icon: 'book' },
      { label: 'Analytics',       path: '/analytics',       module: 'analytics',       icon: 'bar-chart' },
      { label: 'Settings',        path: '/settings',        module: 'settings',        icon: 'cog' },
      { label: 'User Management', path: '/settings/users',  module: 'users',           icon: 'users' },
    ]
    return all.filter(item => canModule(item.module))
  })

  return {
    user, userRole, userProfile, currentUser, factoryId,
    initialized, init, reset, can, canModule, updateProfile, signOut,
    isManager, isAdmin, isEmployee, isOperational, navItems,
  }
}
