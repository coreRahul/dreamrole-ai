import { cn } from '@/lib/utils/cn'

interface SkillGapSummaryProps {
  matchPercentage: number
  matchedCount:    number
  missingCount:    number
  totalCount:      number
  targetRole?:     string | null
  targetCompany?:  string | null
}

function percentageColor(pct: number): string {
  if (pct >= 70) return 'text-green-600'
  if (pct >= 40) return 'text-amber-600'
  return 'text-red-600'
}

function barColor(pct: number): string {
  if (pct >= 70) return 'bg-green-500'
  if (pct >= 40) return 'bg-amber-400'
  return 'bg-red-400'
}

export function SkillGapSummary({
  matchPercentage,
  matchedCount,
  missingCount,
  totalCount,
  targetRole,
  targetCompany,
}: SkillGapSummaryProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Skill Match</h2>
          {(targetRole || targetCompany) && (
            <p className="text-xs text-gray-500 mt-0.5">
              {targetRole && <span>{targetRole}</span>}
              {targetRole && targetCompany && <span> at </span>}
              {targetCompany && <span>{targetCompany}</span>}
            </p>
          )}
        </div>
        <span className={cn('text-3xl font-bold', percentageColor(matchPercentage))}>
          {matchPercentage}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="relative h-3 w-full rounded-full bg-gray-100 overflow-hidden mb-4">
        {/* Matched portion */}
        <div
          className={cn('absolute left-0 top-0 h-full rounded-full transition-all duration-700', barColor(matchPercentage))}
          style={{ width: `${matchPercentage}%` }}
        />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 divide-x divide-gray-100">
        <div className="pr-4 text-center">
          <p className="text-xl font-bold text-green-600">{matchedCount}</p>
          <p className="text-xs text-gray-500">You have</p>
        </div>
        <div className="px-4 text-center">
          <p className="text-xl font-bold text-red-500">{missingCount}</p>
          <p className="text-xs text-gray-500">Missing</p>
        </div>
        <div className="pl-4 text-center">
          <p className="text-xl font-bold text-gray-700">{totalCount}</p>
          <p className="text-xs text-gray-500">Total required</p>
        </div>
      </div>
    </div>
  )
}
