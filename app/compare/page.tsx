'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { GitCompareArrows, Building2, AlertTriangle } from 'lucide-react'
import { ComparisonTable } from '@/components/compare/ComparisonTable'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import { AuthGuard } from '@/components/layout/AuthGuard'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils/cn'
import type { CompanyComparisonData } from '@/types/company'

interface SavedCompany {
  company_slug: string
  company_name: string
}

type PageState = 'loading' | 'empty' | 'ready' | 'comparing' | 'done' | 'error'

export default function ComparePage() {
  const [pageState, setPageState]         = useState<PageState>('loading')
  const [errorMsg, setErrorMsg]           = useState('')
  const [savedCompanies, setSavedCompanies] = useState<SavedCompany[]>([])
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([])
  const [role, setRole]                   = useState('')
  const [comparisons, setComparisons]     = useState<CompanyComparisonData[]>([])
  const [unavailable, setUnavailable]     = useState<string[]>([])
  const [resultRole, setResultRole]       = useState('')

  // Load saved companies on mount
  useEffect(() => {
    async function init() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: companies } = await supabase
        .from('saved_companies')
        .select('company_slug, company_name')
        .eq('user_id', user.id)
        .order('company_name')

      setSavedCompanies(companies ?? [])
      setPageState((companies ?? []).length < 2 ? 'empty' : 'ready')
    }

    init()
  }, []) // eslint-disable-line

  function toggleCompany(slug: string) {
    setSelectedSlugs(prev =>
      prev.includes(slug)
        ? prev.filter(s => s !== slug)
        : [...prev, slug]
    )
  }

  async function runComparison() {
    if (selectedSlugs.length < 2 || !role.trim()) return

    setPageState('comparing')
    setErrorMsg('')

    try {
      const res = await fetch('/api/compare', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ companySlugs: selectedSlugs, role: role.trim() }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Comparison failed')

      setComparisons(data.comparisons ?? [])
      setUnavailable(data.unavailable ?? [])
      setResultRole(data.role ?? role.trim())
      setPageState('done')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setPageState('error')
    }
  }

  const canCompare = selectedSlugs.length >= 2 && !!role.trim()

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50">

        {/* Header */}
        <div className="bg-white border-b border-gray-100">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
            <h1 className="text-2xl font-bold text-gray-900">Compare Companies</h1>
            <p className="mt-1 text-sm text-gray-500">
              See how your dream companies differ for the same role — required skills, salary, location, and more.
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">

          {/* Loading */}
          {pageState === 'loading' && <Spinner fullPage size="lg" />}

          {/* Fewer than 2 saved companies */}
          {pageState === 'empty' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
              <Building2 className="mx-auto h-10 w-10 text-gray-300 mb-4" />
              <h2 className="text-base font-semibold text-gray-900 mb-1">
                Save at least 2 companies to compare them
              </h2>
              <p className="text-sm text-gray-500 mb-5">
                You currently have {savedCompanies.length} saved company{savedCompanies.length !== 1 ? 'ies' : ''}.
                Save a few dream companies first, then come back to compare them side by side.
              </p>
              <Link
                href="/companies"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                <Building2 className="h-4 w-4" />
                Find companies
              </Link>
            </div>
          )}

          {/* Selector — visible whenever companies exist */}
          {(pageState === 'ready' || pageState === 'comparing' || pageState === 'done' || pageState === 'error') && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">

              {/* Company multiselect */}
              <h2 className="text-sm font-semibold text-gray-900 mb-3">
                Select companies <span className="font-normal text-gray-400">(choose 2 or more)</span>
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {savedCompanies.map((c) => {
                  const isSelected = selectedSlugs.includes(c.company_slug)
                  return (
                    <button
                      key={c.company_slug}
                      onClick={() => toggleCompany(c.company_slug)}
                      disabled={pageState === 'comparing'}
                      className={cn(
                        'flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors',
                        isSelected
                          ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-indigo-200 hover:bg-indigo-50/40',
                        pageState === 'comparing' && 'opacity-50 cursor-wait'
                      )}
                    >
                      <span className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                        isSelected ? 'border-indigo-600 bg-indigo-600' : 'border-gray-300'
                      )}>
                        {isSelected && (
                          <svg className="h-3 w-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                            <path d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </span>
                      <span className="truncate">{c.company_name}</span>
                    </button>
                  )
                })}
              </div>

              {/* Role input */}
              <div className="mt-5">
                <h2 className="text-sm font-semibold text-gray-900 mb-3">
                  Compare as <span className="font-normal text-gray-400">(target role)</span>
                </h2>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  disabled={pageState === 'comparing'}
                  placeholder="e.g. Software Engineer, Product Manager"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                />
              </div>

              {/* Compare button */}
              <button
                onClick={runComparison}
                disabled={!canCompare || pageState === 'comparing'}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <GitCompareArrows className="h-4 w-4" />
                {pageState === 'comparing' ? 'Comparing…' : `Compare ${selectedSlugs.length} companies`}
              </button>

              {selectedSlugs.length === 1 && (
                <p className="mt-2 text-xs text-amber-600">Select at least one more company to compare.</p>
              )}
            </div>
          )}

          {/* Comparing spinner */}
          {pageState === 'comparing' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
              <Spinner size="lg" />
              <p className="mt-4 text-sm text-gray-600">Loading job data for each company…</p>
            </div>
          )}

          {/* Error */}
          {pageState === 'error' && (
            <ErrorMessage message={errorMsg} onRetry={runComparison} />
          )}

          {/* Results */}
          {pageState === 'done' && comparisons.length >= 2 && (
            <ComparisonTable companies={comparisons} role={resultRole} />
          )}

          {/* Done but fewer than 2 comparable companies */}
          {pageState === 'done' && comparisons.length < 2 && (
            <ErrorMessage message="Not enough companies with job data to build a comparison. Try selecting other companies." />
          )}

          {/* Unavailable companies notice */}
          {pageState === 'done' && unavailable.length > 0 && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">
                No listings found for: {unavailable.join(', ')}. These companies were excluded from the comparison.
              </p>
            </div>
          )}

        </div>
      </div>
    </AuthGuard>
  )
}
