import Link from 'next/link'
import { MapPin, Clock, Banknote, Briefcase, ExternalLink, Calendar } from 'lucide-react'
import { JobSourceBadge } from './JobSourceBadge'
import { JobSkillTags } from './JobSkillTags'
import { displayValue } from '@/lib/jobs/normalizer'
import { cn } from '@/lib/utils/cn'
import type { Job, WorkArrangement } from '@/types/job'

interface JobCardProps {
  job: Job
  /** If true, show a compact single-line layout (for lists) */
  compact?: boolean
  className?: string
}

const ARRANGEMENT_STYLES: Record<NonNullable<WorkArrangement>, { label: string; className: string }> = {
  remote:  { label: 'Remote',  className: 'bg-teal-50 text-teal-700' },
  hybrid:  { label: 'Hybrid',  className: 'bg-purple-50 text-purple-700' },
  onsite:  { label: 'On-site', className: 'bg-gray-100 text-gray-600' },
}

function formatDate(iso: string | null): string {
  if (!iso) return 'Not disclosed'
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    })
  } catch {
    return 'Not disclosed'
  }
}

export function JobCard({ job, compact = false, className }: JobCardProps) {
  const arrangement = job.work_arrangement
    ? ARRANGEMENT_STYLES[job.work_arrangement]
    : null

  return (
    <div className={cn(
      'group bg-white rounded-xl border border-gray-200 shadow-sm',
      'hover:shadow-md hover:border-indigo-200 transition-all duration-200',
      className
    )}>
      <div className="p-5">

        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {/* Title — links to job detail page */}
            <Link
              href={`/jobs/${job.id}`}
              className="text-base font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors line-clamp-2"
            >
              {job.title}
            </Link>

            {/* Company name */}
            <p className="mt-0.5 text-sm text-gray-500 truncate">{job.company_name}</p>
          </div>

          {/* Source badge */}
          <JobSourceBadge source={job.source} className="shrink-0 mt-0.5" />
        </div>

        {/* Meta row */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {/* Location */}
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{displayValue(job.location)}</span>
          </div>

          {/* Work arrangement */}
          {arrangement ? (
            <span className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
              arrangement.className
            )}>
              <Briefcase className="h-3 w-3" />
              {arrangement.label}
            </span>
          ) : (
            <div className="flex items-center gap-1 text-xs text-gray-400">
              <Briefcase className="h-3.5 w-3.5" />
              <span>Not disclosed</span>
            </div>
          )}

          {/* Salary */}
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Banknote className="h-3.5 w-3.5 shrink-0" />
            <span>{displayValue(job.salary_raw)}</span>
          </div>

          {/* Experience */}
          {job.experience_raw && (
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{job.experience_raw}</span>
            </div>
          )}
        </div>

        {/* Skills */}
        {!compact && job.extracted_skills.length > 0 && (
          <div className="mt-3">
            <JobSkillTags skills={job.extracted_skills} max={5} />
          </div>
        )}

        {/* Footer row */}
        <div className="mt-4 flex items-center justify-between">
          {/* Posted date */}
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Calendar className="h-3.5 w-3.5" />
            <span>{formatDate(job.posted_at)}</span>
          </div>

          {/* Original posting link — always present */}
          <a
            href={job.original_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            View original posting
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

      </div>
    </div>
  )
}
