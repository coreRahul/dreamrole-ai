'use client'

import { useState, useEffect, useMemo } from 'react'
import { Briefcase } from 'lucide-react'
import { JobCard } from '@/components/job/JobCard'
import { JobFilters, type JobFilterState } from '@/components/job/JobFilters'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import type { Job } from '@/types/job'

const PAGE_SIZE = 20

export default function JobsPage() {
  const [jobs, setJobs]       = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState<string | null>(null)
  const [page, setPage]       = useState(1)
  const [filters, setFilters] = useState<JobFilterState>({
    source: '',
    work_arrangement: '',
    query: '',
  })

  async function loadJobs() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/jobs')
      if (!res.ok) throw new Error('Failed to load jobs')
      const data = await res.json()
      setJobs(data.jobs ?? [])
    } catch {
      setError('Job listings are temporarily unavailable. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadJobs() }, [])

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1) }, [filters])

  // Apply filters client-side
  const filtered = useMemo(() => {
    return jobs.filter((job) => {
      if (filters.source && job.source !== filters.source) return false
      if (filters.work_arrangement && job.work_arrangement !== filters.work_arrangement) return false
      if (filters.query) {
        const q = filters.query.toLowerCase()
        const matchTitle   = job.title.toLowerCase().includes(q)
        const matchCompany = job.company_name.toLowerCase().includes(q)
        const matchSkill   = job.extracted_skills.some((s) => s.toLowerCase().includes(q))
        if (!matchTitle && !matchCompany && !matchSkill) return false
      }
      return true
    })
  }, [jobs, filters])

  const paginated  = filtered.slice(0, page * PAGE_SIZE)
  const hasMore    = paginated.length < filtered.length

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Page header */}
      <div className="bg-white border-b border-gray-100">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-2xl font-bold text-gray-900">Browse Jobs</h1>
          <p className="mt-1 text-sm text-gray-500">
            Real listings from Greenhouse, Lever, and Arbeitnow ·{' '}
            <span className="text-xs text-gray-400">refreshed every 6 hours</span>
          </p>

          {/* Filters */}
          {!loading && !error && (
            <div className="mt-5">
              <JobFilters
                filters={filters}
                onChange={setFilters}
                totalCount={filtered.length}
              />
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">

        {/* Loading */}
        {loading && <Spinner fullPage size="lg" />}

        {/* Error */}
        {error && !loading && (
          <ErrorMessage message={error} onRetry={loadJobs} />
        )}

        {/* Empty state */}
        {!loading && !error && filtered.length === 0 && (
          <EmptyState
            icon={Briefcase}
            title={jobs.length === 0 ? 'No jobs available right now' : 'No jobs match your filters'}
            description={
              jobs.length === 0
                ? 'Job listings are fetched from Greenhouse, Lever, and Arbeitnow. Check back shortly.'
                : 'Try adjusting your search or filters.'
            }
            action={
              filters.query || filters.source || filters.work_arrangement
                ? (
                  <button
                    onClick={() => setFilters({ source: '', work_arrangement: '', query: '' })}
                    className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    Clear all filters
                  </button>
                )
                : undefined
            }
          />
        )}

        {/* Job list */}
        {!loading && !error && paginated.length > 0 && (
          <div className="space-y-4">
            {paginated.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}

            {/* Load more */}
            {hasMore && (
              <div className="pt-4 text-center">
                <button
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-gray-300 bg-white px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Load more ({filtered.length - paginated.length} remaining)
                </button>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}
