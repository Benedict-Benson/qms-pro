<template>
  <Teleport to="body">
    <div class="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 w-80">
      <TransitionGroup
        enter-active-class="transition duration-300 ease-out"
        enter-from-class="opacity-0 translate-x-6"
        enter-to-class="opacity-100 translate-x-0"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="opacity-100 translate-x-0"
        leave-to-class="opacity-0 translate-x-6"
      >
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="flex items-start gap-3 p-4 rounded-xl shadow-lg border"
          :class="toastClass(toast.type)"
        >
          <component :is="toastIcon(toast.type)" class="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div class="flex-1 min-w-0">
            <div class="text-[13.5px] font-semibold">{{ toast.title }}</div>
            <div v-if="toast.message" class="text-[12.5px] mt-0.5 opacity-80">{{ toast.message }}</div>
          </div>
          <button class="opacity-50 hover:opacity-100 transition-opacity" @click="remove(toast.id)">
            <IconX class="w-4 h-4" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import type { ToastType } from '~/composables/useToast'

const { toasts, remove } = useToast()

function toastClass(type: ToastType) {
  return {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
  }[type]
}

function toastIcon(type: ToastType) {
  return {
    success: resolveComponent('IconCheckCircle'),
    error: resolveComponent('IconXCircle'),
    warning: resolveComponent('IconAlertTriangle'),
    info: resolveComponent('IconInfoCircle'),
  }[type]
}
</script>
