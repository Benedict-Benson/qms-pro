// @ts-nocheck
// composables/useAuthRoles.ts
// Role-Based Access Control (RBAC)
// Roles: admin, qa_manager, technician, viewer

export const useAuthRoles = () => {
  const supabase = useSupabaseClient() as any
  const user     = useSupabaseUser()

  const userRole    = ref<string | null>(null)
  const userCompany = ref<any>(null)
  const roleLoaded  = ref(false)

  // ── Load role from DB ─────────────────────────
  async function loadRole() {
    if (!user.value || roleLoaded.value) return
    try {
      const { data } = await supabase
        .from('user_roles')
        .select('*, role:role_id(name), company:company_id(id, name, slug)')
        .eq('user_id', user.value.id)
        .single()

      if (data) {
        userRole.value    = data.role?.name ?? 'viewer'
        userCompany.value = data.company ?? null
      } else {
        // Fall back to profiles table role (existing system)
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.value.id)
          .single()
        userRole.value = profile?.role ?? 'viewer'
      }
    } catch {
      userRole.value = 'viewer'
    }
    roleLoaded.value = true
  }

  // ── Permission checks ─────────────────────────
  const isAdmin      = computed(() => userRole.value === 'admin')
  const isQAManager  = computed(() => ['admin', 'qa_manager', 'qm_manager'].includes(userRole.value ?? ''))
  const isTechnician = computed(() => ['admin', 'qa_manager', 'qm_manager', 'technician', 'qa', 'qc'].includes(userRole.value ?? ''))
  const isViewer     = computed(() => userRole.value !== null)

  // ── Granular permissions ──────────────────────
  const can = computed(() => ({
    // Equipment
    addEquipment:       isTechnician.value,
    editEquipment:      isTechnician.value,
    deleteEquipment:    isAdmin.value,
    recordCalibration:  isTechnician.value,
    approveCalibration: isQAManager.value,
    addMaintenance:     isTechnician.value,

    // CAPA
    createCapa:         isTechnician.value,
    editCapa:           isTechnician.value,
    reviewCapa:         isQAManager.value,
    approveCapa:        isQAManager.value,
    closeCapa:          isQAManager.value,

    // Traceability
    logUsage:           isTechnician.value,
    viewImpact:         isViewer.value,

    // Admin
    manageUsers:        isAdmin.value,
    viewAnalytics:      isQAManager.value,
    exportData:         isQAManager.value,
  }))

  // ── Assign role (admin only) ──────────────────
  async function assignRole(targetUserId: string, roleName: string, companyId?: string) {
    if (!isAdmin.value) throw new Error('Only admins can assign roles')

    // Get role id
    const { data: role } = await supabase
      .from('roles')
      .select('id')
      .eq('name', roleName)
      .single()
    if (!role) throw new Error(`Role "${roleName}" not found`)

    const { error } = await supabase.from('user_roles').upsert({
      user_id:     targetUserId,
      role_id:     role.id,
      company_id:  companyId ?? userCompany.value?.id ?? null,
      assigned_by: user.value?.id,
    }, { onConflict: 'user_id,company_id' })
    if (error) throw error
  }

  // ── Get all users with roles (admin view) ─────
  async function fetchUsersWithRoles() {
    const { data } = await supabase
      .from('user_roles')
      .select('*, user:user_id(email), role:role_id(name), company:company_id(name)')
      .order('created_at', { ascending: false })
    return (data ?? []) as any[]
  }

  return {
    userRole, userCompany, roleLoaded,
    isAdmin, isQAManager, isTechnician, isViewer,
    can, loadRole, assignRole, fetchUsersWithRoles,
  }
}