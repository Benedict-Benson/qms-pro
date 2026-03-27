<template>
  <span
    class="inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] font-semibold text-white"
    :class="badgeColor"
  >
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { ROLE_META } from '~/composables/useAuth'

const props = defineProps<{ role: string }>()

const label = computed(() => ROLE_META[props.role]?.label ?? props.role)
const badgeColor = computed(() => ROLE_META[props.role]?.color ?? 'bg-slate-500 text-white')
</script>