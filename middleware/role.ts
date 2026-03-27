// middleware/role.ts
import { ROLE_HOME } from '~/composables/useAuth'

const ROUTE_MODULE: Record<string, string> = {
  '/':                'dashboard',
  '/production':      'production',
  '/quality-control': 'quality_control',
  '/laboratory':      'laboratory',
  '/non-conformance': 'non_conformance',
  '/capa':            'capa',
  '/audits':          'audits',
  '/suppliers':       'suppliers',
  '/equipment':       'equipment',
  '/training':        'training',
  '/documents':       'documents',
  '/analytics':       'analytics',
  '/settings':        'settings',
  '/settings/users':  'users',
  '/portal':          'portal',
}

export default defineNuxtRouteMiddleware(async (to) => {
  const user = useSupabaseUser()
  if (!user.value) return

  const { userRole, initialized, init, canModule } = useAuth()
  if (!initialized.value) await init()

  const role = userRole.value
  if (!role) return

  // Employee only allowed in /portal
  if (role === 'employee') {
    if (!to.path.startsWith('/portal')) return navigateTo('/portal')
    return
  }

  // Non-employees blocked from /portal
  if (to.path.startsWith('/portal')) {
    return navigateTo(ROLE_HOME[role] ?? '/')
  }

  // Check module permission for this route
  const requiredModule = ROUTE_MODULE[to.path]
  if (requiredModule && !canModule(requiredModule)) {
    const home = ROLE_HOME[role] ?? '/'
    if (to.path !== home) return navigateTo(home)
  }
})