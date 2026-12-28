import { cn } from '@/lib/utils/cn'
import type { SkillPriority } from '@/types/roadmap'

type SkillVariant = 'matched' | SkillPriority

interface SkillTagProps {
  skill: string
  variant: SkillVariant
  /** Show frequency count badge (e.g. "in 8 listings") */
  frequency?: number
  className?: string
}

const VARIANT_STYLES: Record<SkillVariant, string> = {
  matched:      'bg-green-100 text-green-800 ring-1 ring-green-200',
  critical:     'bg-red-100 text-red-800 ring-1 ring-red-200',
  important:    'bg-orange-100 text-orange-800 ring-1 ring-orange-200',
  nice_to_have: 'bg-gray-100 text-gray-700 ring-1 ring-gray-200',
}

const PRIORITY_LABELS: Record<SkillPriority, string> = {
  critical:     'Critical',
  important:    'Important',
  nice_to_have: 'Nice to have',
}

export function SkillTag({ skill, variant, frequency, className }: SkillTagProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium',
        VARIANT_STYLES[variant],
        className
      )}
    >
      {skill}
      {variant !== 'matched' && variant in PRIORITY_LABELS && (
        <span className="opacity-60 font-normal">
          · {PRIORITY_LABELS[variant as SkillPriority]}
        </span>
      )}
      {frequency !== undefined && (
        <span className="opacity-50 font-normal">({frequency})</span>
      )}
    </span>
  )
}
