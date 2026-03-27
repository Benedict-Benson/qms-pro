export interface QmsFile {
  path: string
  name: string
  size: number
  type: string
}

export const useFileStorage = () => {
  const supabase = useSupabaseClient() as any
  const BUCKET = 'qms-documents'

  // Get a signed URL for viewing/downloading a file (valid 5 min)
  async function getSignedUrl(path: string, expiresIn = 300): Promise<string | null> {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresIn)
    return data?.signedUrl ?? null
  }

  // Get a signed URL valid for 1 hour (for downloads)
  async function getDownloadUrl(path: string): Promise<string | null> {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600)
    return data?.signedUrl ?? null
  }

  // Save file metadata to attachments table (for NC, CAPA, Audits, Batches etc.)
  async function saveAttachment(entityType: string, entityId: string, files: QmsFile[]) {
    const user = useSupabaseUser()
    const rows = files.map(f => ({
      entity_type: entityType,
      entity_id: entityId,
      file_path: f.path,
      file_name: f.name,
      file_size: f.size,
      file_type: f.type,
      uploaded_by: user.value?.id ?? null,
    }))
    const { error } = await supabase.from('attachments').insert(rows)
    if (error) throw error
  }

  // Fetch attachments for any entity
  async function fetchAttachments(entityType: string, entityId: string): Promise<any[]> {
    const { data } = await supabase
      .from('attachments')
      .select('*, uploader:uploaded_by(full_name)')
      .eq('entity_type', entityType)
      .eq('entity_id', entityId)
      .order('created_at', { ascending: false })
    return data ?? []
  }

  // Delete attachment record + file from storage
  async function deleteAttachment(attachmentId: string, filePath: string) {
    await supabase.storage.from(BUCKET).remove([filePath])
    await supabase.from('attachments').delete().eq('id', attachmentId)
  }

  // Update document record with file info
  async function linkFileToDocument(documentId: string, file: QmsFile) {
    const { error } = await supabase.from('documents').update({
      file_path: file.path,
      file_name: file.name,
      file_size: file.size,
      file_type: file.type,
    }).eq('id', documentId)
    if (error) throw error
  }

  // Update training program with file info
  async function linkFileToProgram(programId: string, file: QmsFile) {
    const { error } = await supabase.from('training_programs').update({
      file_path: file.path,
      file_name: file.name,
      file_size: file.size,
      file_type: file.type,
    }).eq('id', programId)
    if (error) throw error
  }

  function formatSize(bytes: number | null | undefined): string {
    if (!bytes) return '—'
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  function fileIconColor(type: string | null | undefined): string {
    if (!type) return 'bg-slate-400'
    if (type.includes('pdf')) return 'bg-red-500'
    if (type.includes('word') || type.includes('doc')) return 'bg-blue-600'
    if (type.includes('sheet') || type.includes('excel') || type.includes('csv')) return 'bg-emerald-600'
    if (type.includes('presentation') || type.includes('powerpoint')) return 'bg-orange-500'
    if (type.includes('image')) return 'bg-purple-500'
    return 'bg-slate-500'
  }

  function fileExt(name: string | null | undefined): string {
    if (!name) return 'FILE'
    return (name.split('.').pop() ?? 'file').toUpperCase().slice(0, 4)
  }

  return {
    getSignedUrl,
    getDownloadUrl,
    saveAttachment,
    fetchAttachments,
    deleteAttachment,
    linkFileToDocument,
    linkFileToProgram,
    formatSize,
    fileIconColor,
    fileExt,
  }
}