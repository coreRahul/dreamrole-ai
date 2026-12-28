import { cn } from '@/lib/utils/cn'

interface ScoreRingProps {
  score: number
  label: string
  description: string
}

function scoreColor(score: number): string {
  if (score >= 80) return 'text-green-600'
  if (score >= 50) return 'text-amber-500'
  return 'text-red-500'
}

function ringColor(score: number): string {
  if (score >= 80) return 'stroke-green-500'
  if (score >= 50) return 'stroke-amber-400'
  return 'stroke-red-400'
}

function ScoreRing({ score, label, description }: ScoreRingProps) {
  // SVG circle parameters
  const radius      = 36
  const circumference = 2 * Math.PI * radius
  const offset      = circumference - (score / 100) * circumference

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative h-24 w-24">
        {/* Background ring */}
        <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
          <circle
            cx="48" cy="48" r={radius}
            fill="none"
            strokeWidth="8"
            className="stroke-gray-100"
          />
          {/* Score arc */}
          <circle
            cx="48" cy="48" r={radius}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={cn('transition-all duration-700', ringColor(score))}
          />
        </svg>
        {/* Score number */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn('text-xl font-bold', scoreColor(score))}>
            {score}
          </span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold text-gray-900">{label}</p>
        <p className="text-xs text-gray-500 max-w-[120px] leading-snug">{description}</p>
      </div>
    </div>
  )
}

interface ResumeScoreProps {
  scoreCompleteness: number
  scoreSkillMatch: number
  scorePresentation: number
  targetRole?: string | null
  targetCompany?: string | null
}

export function ResumeScore({
  scoreCompleteness,
  scoreSkillMatch,
  scorePresentation,
  targetRole,
  targetCompany,
}: ResumeScoreProps) {
  const overall = Math.round(
    (scoreCompleteness + scoreSkillMatch + scorePresentation) / 3
  )

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Resume Score</h2>
          {targetRole && (
            <p className="text-xs text-gray-500 mt-0.5">
              Analyzed for: {targetRole}
              {targetCompany && ` at ${targetCompany}`}
            </p>
          )}
        </div>
        {/* Overall score badge */}
        <div className={cn(
          'flex h-12 w-12 items-center justify-center rounded-xl text-lg font-bold',
          overall >= 80 ? 'bg-green-100 text-green-700'
          : overall >= 50 ? 'bg-amber-100 text-amber-700'
          : 'bg-red-100 text-red-700'
        )}>
          {overall}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <ScoreRing
          score={scoreCompleteness}
          label="Completeness"
          description="All key sections present"
        />
        <ScoreRing
          score={scoreSkillMatch}
          label="Skill Match"
          description={targetRole ? `Match for ${targetRole}` : 'No target set'}
        />
        <ScoreRing
          score={scorePresentation}
          label="Presentation"
          description="Clarity & structure"
        />
      </div>

      {/* Score legend */}
      <div className="mt-5 flex items-center justify-center gap-4 text-xs text-gray-400">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-green-500" />80+ Great</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" />50-79 Good</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-400" />0-49 Needs work</span>
      </div>
    </div>
  )
}
