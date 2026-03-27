// middleware/auth.ts
export default defineNuxtRouteMiddleware(async (to) => {
  const user = useSupabaseUser()
  const publicPaths = ['/auth/login', '/auth/confirm']
  if (publicPaths.includes(to.path)) return
  if (!user.value) return navigateTo('/auth/login')
})