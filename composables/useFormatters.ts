import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)

export function useFormatters() {
  function formatDate(date: string | Date | null | undefined, fmt = 'YYYY-MM-DD') {
    if (!date) return '—'
    return dayjs(date).format(fmt)
  }

  function formatDateTime(date: string | Date | null | undefined) {
    if (!date) return '—'
    return dayjs(date).format('YYYY-MM-DD HH:mm')
  }

  function timeAgo(date: string | Date | null | undefined) {
    if (!date) return '—'
    return dayjs(date).fromNow()
  }

  function severityClass(severity: string | null | undefined): string {
    if (!severity) return 'badge'
    return {
      high: 'badge badge-high',
      medium: 'badge badge-medium',
      low: 'badge badge-low',
    }[severity] ?? 'badge badge-low'
  }

  function statusClass(status: string | null | undefined): string {
    if (!status) return 'badge badge-open'
    const map: Record<string, string> = {
      open: 'badge badge-open',
      investigating: 'badge badge-investigating',
      resolved: 'badge badge-resolved',
      closed: 'badge badge-approved',
      approved: 'badge badge-approved',
      conditional: 'badge badge-conditional',
      suspended: 'badge badge-fail',
      scheduled: 'badge badge-scheduled',
      preparing: 'badge badge-preparing',
      in_progress: 'badge badge-in-progress',
      completed: 'badge badge-completed-nav',
      draft: 'badge badge-draft',
      under_review: 'badge badge-under-review',
      archived: 'badge badge-draft',
      pending: 'badge badge-pending',
      overdue: 'badge badge-overdue',
      pass: 'badge badge-pass',
      fail: 'badge badge-fail',
      compliant: 'badge badge-compliant',
      non_compliant: 'badge badge-non-compliant',
      observation: 'badge badge-observation',
      not_started: 'badge badge-not-started',
      calibrated: 'badge badge-approved',
      due_soon: 'badge badge-observation',
      external: 'badge badge-external',
      internal: 'badge badge-internal',
    }
    return map[status] ?? 'badge badge-open'
  }

  function statusLabel(status: string | null | undefined): string {
    if (!status) return '—'
    return status
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c: string) => c.toUpperCase())
  }

  function daysUntil(date: string | null | undefined): number {
    if (!date) return 0
    return dayjs(date).diff(dayjs(), 'day')
  }

  function isOverdue(date: string | null | undefined): boolean {
    if (!date) return false
    return dayjs(date).isBefore(dayjs(), 'day')
  }

  return {
    formatDate, formatDateTime, timeAgo,
    severityClass, statusClass, statusLabel,
    daysUntil, isOverdue,
  }
}