<template>
  <div class="card">
    <div class="flex items-center justify-between mb-3">
      <div class="w-9 h-9 rounded-xl flex items-center justify-center" :class="iconBg"><slot name="icon" /></div>
    </div>
    <div class="text-[26px] font-bold" :class="valueColor">{{ value }}</div>
    <div class="text-[12.5px] text-slate-500 mt-1">{{ label }}</div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ label: string; value: string; color?: string }>()
const colorMap = { blue:"text-blue-600", green:"text-emerald-600", orange:"text-amber-500", red:"text-red-500" }
const bgMap = { blue:"bg-blue-100", green:"bg-emerald-100", orange:"bg-amber-100", red:"bg-red-100" }
const valueColor = computed(() => (colorMap)[props.color ?? "blue"] ?? "text-blue-600")
const iconBg = computed(() => (bgMap)[props.color ?? "blue"] ?? "bg-blue-100")
</script>