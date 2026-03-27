const fs = require('fs');
const c = [
'<template>',
'  <Teleport to="body">',
'    <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" enter-to-class="opacity-100" leave-active-class="transition duration-150 ease-in" leave-from-class="opacity-100" leave-to-class="opacity-0">',
'      <div v-if="modelValue" class="fixed inset-0 z-50 flex items-center justify-center p-4" style="background: rgba(0,0,0,0.5);" @click.self="(chr39update:modelValuechr39, false)">',
'        <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0 scale-95" enter-to-class="opacity-100 scale-100" leave-active-class="transition duration-150 ease-in" leave-from-class="opacity-100 scale-100" leave-to-class="opacity-0 scale-95">',
'          <div v-if="modelValue" class="bg-white rounded-xl shadow-2xl w-full flex flex-col" :style="chr96max-width: px; max-height: 90vh;chr96">',
'            <div class="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">',
'              <div>',
'                <h2 class="text-[16px] font-semibold text-slate-900">{{ title }}</h2>',
'                <p v-if="subtitle" class="text-slate-500 text-[13px] mt-0.5">{{ subtitle }}</p>',
'              </div>',
'              <button class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors" @click="(chr39update:modelValuechr39, false)">',
'                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
'              </button>',
'            </div>',
'            <div class="px-6 py-5 overflow-y-auto flex-1 min-h-0"><slot /></div>',
'            <div v-if=".footer" class="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2.5 shrink-0"><slot name="footer" /></div>',
'          </div>',
'        </Transition>',
'      </div>',
'    </Transition>',
'  </Teleport>',
'</template>',
'',
'<script setup lang="ts">',
'withDefaults(defineProps<{',
'  modelValue: boolean',
'  title: string',
'  subtitle?: string',
'  maxWidth?: number',
'}>(), { maxWidth: 560 })',
'defineEmits<{ chr39update:modelValuechr39: [value: boolean] }>()',
'</script>'
].join('\n')
 .replace(/chr39/g, String.fromCharCode(39))
 .replace(/chr96/g, String.fromCharCode(96));
fs.writeFileSync('components/ui/QmsModal.vue', c, 'utf8');
console.log('Done');
