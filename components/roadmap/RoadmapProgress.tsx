import { cn } from '@/lib/utils/cn'
import type { RoadmapStatus, SkillPriority } from '@/types/roadmap'

export interface RoadmapProgressData {
  total:      number
  completed:  number
  inProgress: number
  notStarted: number
}

interface RoadmapProgressProps {
  data:    RoadmapProgressData
  /** Counts of remaining items by priority */
  remainingByPriority?: Partial<Record<SkillPriority, number>>
}

export function RoadmapProgress({ data, remainingByPriority }: RoadmapProgressProps) {
  const pct = data.total === 0 ? 0 : Math.round((data.completed / data.total) * 100)

  const barColor =
    pct === 100 ? 'bg-green-500'
    : pct >= 50 ? 'bg-indigo-500'
    : 'bg-indigo-400'

  const labelColor =
    pct === 100 ? 'text-green-600'
    : 'text-indigo-600'

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Your Progress</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {data.completed} of {data.total} skills completed
          </p>
        </div>
        <span className={cn('text-3xl font-bold', labelColor)}>
          {pct}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="relative h-3 w-full rounded-full bg-gray-100 overflow-hidden mb-5">
        <div
          className={cn('absolute left-0 top-0 h-full rounded-full transition-all duration-700', barColor)}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Status breakdown */}
      <div className="grid grid-cols-3 divide-x divide-gray-100 mb-4">
        <div className="pr-3 text-center">
          <p className="text-lg font-bold text-green-600">{data.completed}</p>
          <p className="text-xs text-gray-500">Completed</p>
        </div>
        <div className="px-3 text-center">
          <p className="text-lg font-bold text-indigo-500">{data.inProgress}</p>
          <p className="text-xs text-gray-500">In Progress</p>
        </div>
        <div className="pl-3 text-center">
          <p className="text-lg font-bold text-gray-400">{data.notStarted}</p>
          <p className="text-xs text-gray-500">Not Started</p>
        </div>
      </div>

      {/* Remaining by priority */}
      {remainingByPriority && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-3 border-t border-gray-100">
          {(['critical', 'important', 'nice_to_have'] as SkillPriority[]).map((p) => {
            const count = remainingByPriority[p] ?? 0
            if (count === 0) return null
            const styles =
              p === 'critical'     ? 'bg-red-50 text-red-600'
              : p === 'important'  ? 'bg-orange-50 text-orange-600'
              :                       'bg-gray-100 text-gray-600'
            const label =
              p === 'critical'     ? 'Critical'
              : p === 'important'  ? 'Important'
              :                       'Nice to Have'
            return (
              <span key={p} className={cn('rounded-full px-3 py-1 text-xs font-medium', styles)}>
                {count} {label} remaining
              </span>
            )
          })}
          {data.completed === data.total && data.total > 0 && (
            <p className="w-full text-center text-sm font-medium text-green-600 pt-2">
              🎉 Roadmap complete — you&apos;re ready to apply!
            </p>
          )}
        </div>
      )}
    </div>
  )
}
