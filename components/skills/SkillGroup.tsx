import { SkillTag } from './SkillTag'
import { cn } from '@/lib/utils/cn'
import type { SkillPriority } from '@/types/roadmap'
import type { MissingSkill } from '@/types/roadmap'

// ── Matched skills group ──────────────────────────────────────────────────────

interface MatchedGroupProps {
  skills:    string[]
  className?: string
}

export function MatchedSkillGroup({ skills, className }: MatchedGroupProps) {
  return (
    <div className={cn('bg-white rounded-2xl border border-gray-200 shadow-sm p-6', className)}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">
          Skills You Have
        </h2>
        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
          {skills.length}
        </span>
      </div>

      {skills.length === 0 ? (
        <p className="text-sm text-gray-400 italic">
          No matching skills found. Update your resume or choose a different target.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <SkillTag key={skill} skill={skill} variant="matched" />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Missing skills group ──────────────────────────────────────────────────────

interface MissingGroupProps {
  skills:    MissingSkill[]
  className?: string
}

const PRIORITY_SECTIONS: { priority: SkillPriority; label: string; color: string }[] = [
  { priority: 'critical',     label: 'Critical',     color: 'text-red-600 bg-red-50 ring-red-200' },
  { priority: 'important',    label: 'Important',    color: 'text-orange-600 bg-orange-50 ring-orange-200' },
  { priority: 'nice_to_have', label: 'Nice to Have', color: 'text-gray-600 bg-gray-50 ring-gray-200' },
]

export function MissingSkillGroup({ skills, className }: MissingGroupProps) {
  const byPriority = (p: SkillPriority) => skills.filter((s) => s.priority === p)

  return (
    <div className={cn('bg-white rounded-2xl border border-gray-200 shadow-sm p-6', className)}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">
          Skills You&apos;re Missing
        </h2>
        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-600">
          {skills.length}
        </span>
      </div>

      {skills.length === 0 ? (
        <p className="text-sm text-gray-400 italic">
          Great — no skill gaps found for this role!
        </p>
      ) : (
        <div className="space-y-5">
          {PRIORITY_SECTIONS.map(({ priority, label, color }) => {
            const group = byPriority(priority)
            if (group.length === 0) return null
            return (
              <div key={priority}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1', color)}>
                    {label}
                  </span>
                  <span className="text-xs text-gray-400">{group.length} skill{group.length !== 1 ? 's' : ''}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {group.map((item) => (
                    <SkillTag
                      key={item.skill}
                      skill={item.skill}
                      variant={priority}
                      frequency={item.frequency}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {skills.length > 0 && (
        <p className="mt-4 text-xs text-gray-400">
          Numbers in brackets show how many job listings require that skill.
        </p>
      )}
    </div>
  )
}
