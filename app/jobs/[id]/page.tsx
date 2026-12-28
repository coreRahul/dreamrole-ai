import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, MapPin, Briefcase, Banknote,
  Clock, Calendar, ExternalLink, Building2,
} from 'lucide-react'
import { getJobById } from '@/lib/jobs/fetcher'
import { displayValue } from '@/lib/jobs/normalizer'
import { JobSourceBadge } from '@/components/job/JobSourceBadge'
import { JobSkillTags } from '@/components/job/JobSkillTags'

// This page queries the database per request — never prerendered statically.
export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ id: string }>
}

function FieldRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  const isDisclosed = value !== 'Not disclosed'
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-100">
        <Icon className="h-3.5 w-3.5 text-gray-500" />
      </div>
      <div>
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
        <p className={isDisclosed ? 'text-sm text-gray-900 mt-0.5' : 'text-sm text-gray-400 mt-0.5 italic'}>
          {value}
        </p>
      </div>
    </div>
  )
}

function formatDate(iso: string | null): string {
  if (!iso) return 'Not disclosed'
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric',
    })
  } catch {
    return 'Not disclosed'
  }
}

export default async function JobDetailPage({ params }: PageProps) {
  const { id } = await params
  const job = await getJobById(id)

  if (!job) notFound()

  const workLabel = job.work_arrangement
    ? job.work_arrangement.charAt(0).toUpperCase() + job.work_arrangement.slice(1)
    : null

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">

        {/* Back link */}
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Jobs
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Main content — left 2/3 */}
          <div className="lg:col-span-2 space-y-6">

            {/* Header card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-gray-900 leading-tight">{job.title}</h1>
                  <div className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                    <Building2 className="h-4 w-4" />
                    <span>{job.company_name}</span>
                  </div>
                </div>
                <JobSourceBadge source={job.source} className="shrink-0" />
              </div>

              {/* Skills */}
              {job.extracted_skills.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                    Required Skills
                  </p>
                  <JobSkillTags skills={job.extracted_skills} max={15} />
                </div>
              )}

              {/* Apply button */}
              <div className="mt-5">
                <a
                  href={job.original_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                >
                  Apply on {job.source.charAt(0).toUpperCase() + job.source.slice(1)}
                  <ExternalLink className="h-4 w-4" />
                </a>
                <p className="mt-2 text-xs text-gray-400">
                  Opens the original job posting on {job.source}.
                </p>
              </div>
            </div>

            {/* Job description */}
            {job.description_raw && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <h2 className="text-base font-semibold text-gray-900 mb-4">Job Description</h2>
                <div className="prose prose-sm prose-gray max-w-none">
                  <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                    {job.description_raw.slice(0, 3000)}
                    {job.description_raw.length > 3000 && (
                      <>
                        {'…'}
                        <a
                          href={job.original_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-1 text-indigo-600 hover:text-indigo-800 text-xs font-medium"
                        >
                          Read full description →
                        </a>
                      </>
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar — right 1/3 */}
          <div className="space-y-6">

            {/* Job details card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
              <h2 className="text-sm font-semibold text-gray-900 mb-1">Job Details</h2>
              <p className="text-xs text-gray-400 mb-3">
                Fields shown exactly as disclosed. Missing data is not estimated.
              </p>

              <FieldRow icon={MapPin}    label="Location"       value={displayValue(job.location)} />
              <FieldRow icon={Briefcase} label="Work arrangement" value={workLabel ?? 'Not disclosed'} />
              <FieldRow icon={Banknote}  label="Salary"         value={displayValue(job.salary_raw)} />
              <FieldRow icon={Clock}     label="Experience"     value={displayValue(job.experience_raw)} />
              <FieldRow icon={Calendar}  label="Date posted"    value={formatDate(job.posted_at)} />
            </div>

            {/* Source card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
              <h2 className="text-sm font-semibold text-gray-900 mb-3">Source</h2>
              <div className="flex items-center gap-2 mb-3">
                <JobSourceBadge source={job.source} />
              </div>
              <p className="text-xs text-gray-500 mb-3">
                This listing was fetched from {job.source} and links directly to the original posting.
              </p>
              <a
                href={job.original_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                View original posting
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
