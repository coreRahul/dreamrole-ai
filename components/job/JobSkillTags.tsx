import { cn } from '@/lib/utils/cn'

interface JobSkillTagsProps {
  skills: string[]
  /** Max number of tags to show before collapsing */
  max?: number
  className?: string
}

export function JobSkillTags({ skills, max = 5, className }: JobSkillTagsProps) {
  if (!skills || skills.length === 0) return null

  const visible  = skills.slice(0, max)
  const overflow = skills.length - max

  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {visible.map((skill) => (
        <span
          key={skill}
          className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
        >
          {skill}
        </span>
      ))}
      {overflow > 0 && (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-500">
          +{overflow} more
        </span>
      )}
    </div>
  )
}
