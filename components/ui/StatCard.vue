<template>
  <div class="stat-card">
    <div>
      <div class="stat-label">{{ label }}</div>
      <div class="stat-value">{{ value ?? 0 }}</div>
      <div v-if="sub" class="text-[11.5px] mt-1" :class="subClass">{{ sub }}</div>
    </div>
    <div class="stat-icon" :class="`stat-icon-${color}`">
      <slot name="icon" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label: string
  value?: number | string
  color?: string
  sub?: string
  subClass?: string
}>()
</script>