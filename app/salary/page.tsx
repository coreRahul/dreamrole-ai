'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Banknote, MapPin, Briefcase, ExternalLink, Info, Calendar } from 'lucide-react'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import { JobSourceBadge } from '@/components/job/JobSourceBadge'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils/cn'
import type { Job } from '@/types/job'

interface SavedCompany {
  company_slug: string
  company_name: string
}

type PageState = 'loading' | 'done' | 'error' | 'empty'

export default function SalaryPage() {
  const [pageState, setPageState]         = useState<PageState>('loading')
  const [errorMsg, setErrorMsg]           = useState('')
  const [jobs, setJobs]                  = useState<Job[]>([])
  const [savedCompanies, setSavedCompanies] = useState<SavedCompany[]>([])
  const [companyFilter, setCompanyFilter] = useState('')
  const [arrangementFilter, setArrangementFilter] = useState('')
  const [query, setQuery]                 = useState('')
  const [disclosureNote, setDisclosureNote] = useState<string | undefined>()

  // Load saved companies for the filter dropdown (works for anonymous users too — read-only)
  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      const { data: companies } = await supabase
        .from('saved_companies')
        .select('company_slug, company_name')
        .eq('user_id', data.user.id)
        .order('company_name')
      setSavedCompanies(companies ?? [])
    })
  }, []) // eslint-disable-line

  const loadSalaryData = useCallback(async () => {
    setPageState('loading')
    setErrorMsg('')

    try {
      // Server-side filters — company slug and work arrangement
      const params = new URLSearchParams()
      if (companyFilter) params.set('company', companyFilter)
      if (arrangementFilter) params.set('arrangement', arrangementFilter)

      const res = await fetch(`/api/salary?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Failed to load salary data')

      setJobs(data.jobs ?? [])
      setDisclosureNote(data.disclosureNote)
      setPageState((data.jobs ?? []).length === 0 ? 'empty' : 'done')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Salary data is temporarily unavailable.')
      setPageState('error')
    }
  }, [companyFilter, arrangementFilter])

  // Reload when filters change
  useEffect(() => { loadSalaryData() }, [loadSalaryData])

  // Additional client-side text filtering across title/company/salary/location
  const filtered = jobs.filter((job) => {
    if (!query) return true
    const q = query.toLowerCase()
    return (
      job.title.toLowerCase().includes(q) ||
      job.company_name.toLowerCase().includes(q) ||
      (job.salary_raw ?? '').toLowerCase().includes(q) ||
      (job.location ?? '').toLowerCase().includes(q)
    )
  })

  function formatDate(iso: string | null): string {
    if (!iso) return 'Not disclosed'
    try {
      return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    } catch {
      return 'Not disclosed'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-2xl font-bold text-gray-900">Salary & Location Intelligence</h1>
          <p className="mt-1 text-sm text-gray-500">
            Real salary figures and locations from live job listings.
          </p>

          {/* Transparency note — always visible per requirements */}
          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-blue-50 border border-blue-100 px-4 py-3">
            <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed text-blue-800">
              Salary figures are shown only where explicitly disclosed in the original job posting.
              No estimates are shown. When a company does not disclose salary, its listings simply
              do not appear here.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-5">

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Text search */}
            <input
              type="search"
              placeholder="Search role, company, location…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />

            {/* Company filter — saved companies only */}
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">All companies</option>
              {savedCompanies.map((c) => (
                <option key={c.company_slug} value={c.company_slug}>
                  {c.company_name}
                </option>
              ))}
            </select>

            {/* Arrangement filter */}
            <select
              value={arrangementFilter}
              onChange={(e) => setArrangementFilter(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">All arrangements</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
            </select>
          </div>
        </div>

        {/* Loading */}
        {pageState === 'loading' && <Spinner fullPage size="lg" />}

        {/* Error */}
        {pageState === 'error' && (
          <ErrorMessage message={errorMsg} onRetry={loadSalaryData} />
        )}

        {/* Empty */}
        {pageState === 'empty' && (
          <EmptyState
            icon={Banknote}
            title="No salary data available for these filters"
            description={
              disclosureNote ??
              'This information is only shown when companies disclose it in their job listings. Try clearing filters or check back later.'
            }
            action={
              (companyFilter || arrangementFilter || query) ? (
                <button
                  onClick={() => { setCompanyFilter(''); setArrangementFilter(''); setQuery('') }}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                >
                  Clear all filters
                </button>
              ) : undefined
            }
          />
        )}

        {/* Results */}
        {pageState === 'done' && filtered.length === 0 && (
          <EmptyState
            icon={Banknote}
            title={`No results for "${query}"`}
            description="Try a different search term."
            action={
              <button
                onClick={() => setQuery('')}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
              >
                Clear search
              </button>
            }
          />
        )}

        {pageState === 'done' && filtered.length > 0 && (
          <>
            <p className="text-sm text-gray-500">
              Showing <span className="font-semibold text-gray-900">{filtered.length}</span>{' '}
              listing{filtered.length !== 1 ? 's' : ''} with disclosed salary
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filtered.map((job) => (
                <div
                  key={job.id}
                  className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all"
                >
                  <div className="p-5">

                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/jobs/${job.id}`}
                        className="text-sm font-semibold text-gray-900 hover:text-indigo-600 transition-colors line-clamp-2"
                      >
                        {job.title}
                      </Link>
                      <JobSourceBadge source={job.source} className="shrink-0" />
                    </div>

                    <p className="mt-0.5 text-xs text-gray-500 truncate">{job.company_name}</p>

                    {/* Salary — the hero value of this card */}
                    <div className="mt-4 rounded-xl bg-green-50 border border-green-100 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Banknote className="h-4 w-4 text-green-600 shrink-0" />
                        <p className="text-sm font-bold text-green-800 truncate">
                          {job.salary_raw}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-green-600">As disclosed in the original posting</p>
                    </div>

                    {/* Meta */}
                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                        <span className="truncate">{job.location ?? 'Not disclosed'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Briefcase className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                        {job.work_arrangement ? (
                          <span className={cn(
                            'rounded-full px-2 py-0.5 font-medium capitalize',
                            job.work_arrangement === 'remote'  && 'bg-teal-50 text-teal-700',
                            job.work_arrangement === 'hybrid'  && 'bg-purple-50 text-purple-700',
                            job.work_arrangement === 'onsite'  && 'bg-gray-100 text-gray-600'
                          )}>
                            {job.work_arrangement}
                          </span>
                        ) : (
                          <span className="italic text-gray-400">Not disclosed</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-gray-400">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>{formatDate(job.posted_at)}</span>
                      </div>
                    </div>

                    {/* Source link — always present */}
                    <a
                      href={job.original_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                      View original posting
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

      </div>
    </div>
  )
}
