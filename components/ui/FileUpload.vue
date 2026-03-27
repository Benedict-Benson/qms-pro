<template>
  <div>
    <!-- Drop Zone -->
    <div
      class="relative border-2 border-dashed rounded-xl transition-all duration-200 cursor-pointer"
      :class="[
        isDragging ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/50',
        uploading ? 'pointer-events-none opacity-60' : ''
      ]"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDrop"
      @click="fileInput?.click()"
    >
      <input
        ref="fileInput"
        type="file"
        class="hidden"
        :accept="accept"
        :multiple="multiple"
        @change="onFileChange"
      />

      <div class="flex flex-col items-center justify-center py-8 px-4 text-center">
        <div v-if="uploading" class="flex flex-col items-center gap-3">
          <svg class="w-8 h-8 text-blue-500 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
          <div class="text-[13.5px] font-medium text-blue-600">Uploading {{ uploadingName }}...</div>
          <div class="w-48 h-1.5 bg-blue-100 rounded-full overflow-hidden">
            <div class="h-full bg-blue-500 rounded-full transition-all duration-300" :style="{ width: progress + '%' }"></div>
          </div>
          <div class="text-[12px] text-slate-400">{{ progress }}%</div>
        </div>
        <div v-else>
          <svg class="w-10 h-10 mx-auto mb-3 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          <div class="text-[14px] font-semibold text-slate-600 mb-1">
            <span class="text-blue-600">Click to upload</span> or drag & drop
          </div>
          <div class="text-[12.5px] text-slate-400">{{ hint }}</div>
        </div>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error" class="mt-2 text-[12.5px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
      {{ error }}
    </div>

    <!-- Uploaded Files List -->
    <div v-if="uploadedFiles.length > 0" class="mt-3 space-y-2">
      <div
        v-for="f in uploadedFiles"
        :key="f.path"
        class="flex items-center gap-3 px-3 py-2.5 bg-white border border-slate-200 rounded-lg"
      >
        <div class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" :class="fileIconBg(f.type)">
          <span class="text-[10px] font-bold text-white uppercase">{{ fileExt(f.name) }}</span>
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-[13px] font-medium text-slate-700 truncate">{{ f.name }}</div>
          <div class="text-[11.5px] text-slate-400">{{ formatSize(f.size) }}</div>
        </div>
        <div class="flex items-center gap-2">
          <button
            class="text-[12.5px] text-blue-600 hover:underline"
            @click.stop="previewFile(f)"
          >
            {{ isPreviewable(f.type) ? 'Preview' : 'Download' }}
          </button>
          <button
            class="text-[12.5px] text-red-500 hover:underline"
            @click.stop="removeFile(f)"
          >
            Remove
          </button>
        </div>
      </div>
    </div>

    <!-- PDF Preview Modal -->
    <Teleport to="body">
      <div
        v-if="previewUrl"
        class="fixed inset-0 z-[200] flex items-center justify-center p-4"
        style="background: rgba(0,0,0,0.7)"
        @click.self="previewUrl = ''"
      >
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
          <div class="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <span class="text-[15px] font-semibold text-slate-800">{{ previewName }}</span>
            <div class="flex items-center gap-3">
              <a :href="previewUrl" download :filename="previewName" class="btn-outline text-[12.5px] py-1.5 px-3">
                Download
              </a>
              <button
                class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
                @click="previewUrl = ''"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
          <div class="flex-1 overflow-auto">
            <iframe v-if="previewType === 'pdf'" :src="previewUrl" class="w-full h-[75vh] border-0"></iframe>
            <img v-else-if="previewType === 'image'" :src="previewUrl" class="max-w-full mx-auto p-4" />
            <div v-else class="py-16 text-center text-slate-400">Preview not available. <a :href="previewUrl" download class="text-blue-600 underline">Download instead</a></div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  bucket?: string
  folder?: string
  accept?: string
  multiple?: boolean
  hint?: string
  existingFiles?: { path: string; name: string; size: number; type: string }[]
}>(), {
  bucket: 'qms-documents',
  folder: 'general',
  accept: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.txt,.csv',
  multiple: true,
  hint: 'PDF, Word, Excel, PowerPoint, Images up to 50MB',
  existingFiles: () => [],
})

const emit = defineEmits<{
  uploaded: [files: { path: string; name: string; size: number; type: string }[]]
  removed: [path: string]
}>()

const supabase = useSupabaseClient() as any
const fileInput = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
const uploading = ref(false)
const uploadingName = ref('')
const progress = ref(0)
const error = ref('')
const previewUrl = ref('')
const previewName = ref('')
const previewType = ref('')

const uploadedFiles = ref<{ path: string; name: string; size: number; type: string }[]>([...props.existingFiles])

watch(() => props.existingFiles, (val) => {
  uploadedFiles.value = [...val]
}, { deep: true })

function onDrop(e: DragEvent) {
  isDragging.value = false
  const files = Array.from(e.dataTransfer?.files ?? [])
  if (files.length) uploadFiles(files)
}

function onFileChange(e: Event) {
  const files = Array.from((e.target as HTMLInputElement).files ?? [])
  if (files.length) uploadFiles(files)
  if (fileInput.value) fileInput.value.value = ''
}

async function uploadFiles(files: File[]) {
  error.value = ''
  for (const file of files) {
    if (file.size > 50 * 1024 * 1024) {
      error.value = `${file.name} exceeds 50MB limit`
      continue
    }
    uploading.value = true
    uploadingName.value = file.name
    progress.value = 10

    const ext = file.name.split('.').pop()
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const path = `${props.folder}/${Date.now()}_${safeName}`

    try {
      progress.value = 30
      const { error: err } = await supabase.storage
        .from(props.bucket)
        .upload(path, file, { cacheControl: '3600', upsert: false })

      if (err) throw err
      progress.value = 100

      const uploaded = { path, name: file.name, size: file.size, type: file.type }
      uploadedFiles.value.push(uploaded)
      emit('uploaded', uploadedFiles.value)
    } catch (e: any) {
      error.value = e.message ?? 'Upload failed'
    } finally {
      uploading.value = false
      uploadingName.value = ''
      progress.value = 0
    }
  }
}

async function removeFile(f: { path: string; name: string; size: number; type: string }) {
  const { error: err } = await supabase.storage.from(props.bucket).remove([f.path])
  if (!err) {
    uploadedFiles.value = uploadedFiles.value.filter(x => x.path !== f.path)
    emit('removed', f.path)
    emit('uploaded', uploadedFiles.value)
  } else {
    error.value = err.message
  }
}

async function previewFile(f: { path: string; name: string; size: number; type: string }) {
  const { data } = await supabase.storage.from(props.bucket).createSignedUrl(f.path, 300)
  if (data?.signedUrl) {
    previewUrl.value = data.signedUrl
    previewName.value = f.name
    previewType.value = f.type.includes('pdf') ? 'pdf' : f.type.includes('image') ? 'image' : 'other'
  }
}

function isPreviewable(type: string) {
  return type?.includes('pdf') || type?.includes('image')
}

function fileExt(name: string) {
  return name.split('.').pop()?.slice(0, 4) ?? 'file'
}

function fileIconBg(type: string) {
  if (type?.includes('pdf')) return 'bg-red-500'
  if (type?.includes('word') || type?.includes('doc')) return 'bg-blue-600'
  if (type?.includes('sheet') || type?.includes('excel') || type?.includes('csv')) return 'bg-emerald-600'
  if (type?.includes('presentation') || type?.includes('powerpoint')) return 'bg-orange-500'
  if (type?.includes('image')) return 'bg-purple-500'
  return 'bg-slate-500'
}

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}
</script>