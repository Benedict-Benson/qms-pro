<template>
  <span :class="badgeClass">
    <slot>{{ label }}</slot>
  </span>
</template>

<script setup lang="ts">
const props = defineProps<{
  status?: string
  label?: string
}>()

const { statusClass } = useFormatters()

const badgeClass = computed(() =>
  props.status ? statusClass(props.status) : 'badge'
)
</script>
