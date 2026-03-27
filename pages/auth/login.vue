<template>
  <div class="w-full max-w-sm">
    <!-- Logo -->
    <div class="text-center mb-8">
      <div class="w-14 h-14 rounded-2xl bg-navy flex items-center justify-center mx-auto mb-4">
        <svg class="w-7 h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
      </div>
      <h1 class="text-[24px] font-bold text-slate-900 tracking-tight">QMS Pro</h1>
      <p class="text-slate-500 text-[13.5px] mt-1.5">Quality Management System</p>
    </div>

    <div class="card shadow-card-hover">
      <h2 class="text-[17px] font-semibold mb-1.5">Welcome back</h2>
      <p class="text-slate-500 text-[13px] mb-6">Sign in to your account</p>

      <div class="space-y-4">
        <div>
          <label class="block text-[12.5px] font-medium text-slate-600 mb-1.5">Email</label>
          <input
            v-model="form.email"
            type="email"
            autocomplete="email"
            class="qms-input"
            placeholder="you@company.com"
            @keyup.enter="login"
          />
        </div>
        <div>
          <label class="flex items-center justify-between text-[12.5px] font-medium text-slate-600 mb-1.5">
            Password
            <a href="#" class="text-blue-600 font-normal hover:underline">Forgot password?</a>
          </label>
          <div class="relative">
            <input
              v-model="form.password"
              :type="showPw ? 'text' : 'password'"
              autocomplete="current-password"
              class="qms-input pr-10"
              placeholder="••••••••"
              @keyup.enter="login"
            />
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              @click="showPw = !showPw"
            >
              <svg v-if="!showPw" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              <svg v-else class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
            </button>
          </div>
        </div>

        <div v-if="error" class="text-red-600 text-[12.5px] bg-red-50 px-3 py-2 rounded-lg border border-red-200 flex items-center gap-2">
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          {{ error }}
        </div>

        <button
          class="btn-primary w-full justify-center py-2.5"
          :disabled="loading"
          @click="login"
        >
          <div v-if="loading" class="flex items-center gap-2">
            <div class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Signing in...
          </div>
          <span v-else>Sign In</span>
        </button>
      </div>
    </div>

    <p class="text-center text-[12.5px] text-slate-400 mt-6">
      Plant A – Main Facility · v2.1.0
    </p>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Login — QMS Pro' })

const supabase = useSupabaseClient() as any
const router = useRouter()

const form = reactive({ email: '', password: '' })
const loading = ref(false)
const error = ref('')
const showPw = ref(false)

async function login() {
  if (!form.email || !form.password) {
    error.value = 'Please enter your email and password.'
    return
  }
  loading.value = true
  error.value = ''

  try {
    const { data, error: err } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    })

    if (err) throw err

    // Get role from profiles table
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single()

    const role = profile?.role ?? 'employee'

    // Route by role
    if (role === 'employee') {
      await router.push('/portal')
    } else {
      await router.push('/')
    }
  } catch (e: any) {
    error.value = e.message ?? 'Login failed. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>