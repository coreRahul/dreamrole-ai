import { cn } from '@/lib/utils/cn'
import type { JobSource } from '@/types/job'

interface JobSourceBadgeProps {
  source: JobSource
  className?: string
}

const SOURCE_STYLES: Record<JobSource, { label: string; className: string }> = {
  greenhouse: {
    label: 'Greenhouse',
    className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  },
  lever: {
    label: 'Lever',
    className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
  },
  arbeitnow: {
    label: 'Arbeitnow',
    className: 'bg-gray-100 text-gray-600 ring-1 ring-gray-200',
  },
}

export function JobSourceBadge({ source, className }: JobSourceBadgeProps) {
  const { label, className: styleClass } = SOURCE_STYLES[source] ?? SOURCE_STYLES.arbeitnow

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        styleClass,
        className
      )}
    >
      Source: {label}
    </span>
  )
}
