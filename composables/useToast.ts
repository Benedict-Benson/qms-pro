export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  type: ToastType
  title: string
  message?: string
  duration?: number
}

const toasts = ref<Toast[]>([])

export function useToast() {
  function add(toast: Omit<Toast, 'id'>) {
    const id = Math.random().toString(36).slice(2)
    toasts.value.push({ id, duration: 4000, ...toast })
    setTimeout(() => remove(id), toast.duration ?? 4000)
  }

  function remove(id: string) {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  function success(title: string, message?: string) {
    add({ type: 'success', title, message })
  }

  function error(title: string, message?: string) {
    add({ type: 'error', title, message })
  }

  function warning(title: string, message?: string) {
    add({ type: 'warning', title, message })
  }

  function info(title: string, message?: string) {
    add({ type: 'info', title, message })
  }

  return { toasts: readonly(toasts), add, remove, success, error, warning, info }
}
