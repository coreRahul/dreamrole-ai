'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, Building2 } from 'lucide-react'
import { CompanyCard } from '@/components/company/CompanyCard'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import { createClient } from '@/lib/supabase/client'

interface CompanyResult {
  slug: string
  name: string
  industry: string | null
  headquarters: string | null
  source: string | null
}

type SearchState = 'idle' | 'loading' | 'done' | 'error'

export default function CompaniesPage() {
  const [query, setQuery]           = useState('')
  const [results, setResults]       = useState<CompanyResult[]>([])
  const [savedSlugs, setSavedSlugs] = useState<Set<string>>(new Set())
  const [state, setState]           = useState<SearchState>('idle')
  const [errorMsg, setErrorMsg]     = useState('')
  const debounceRef                 = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load the user's saved companies on mount so Save buttons show correct state
  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      const { data: saved } = await supabase
        .from('saved_companies')
        .select('company_slug')
        .eq('user_id', data.user.id)
      if (saved) {
        setSavedSlugs(new Set(saved.map((r) => r.company_slug)))
      }
    })
  }, []) // eslint-disable-line

  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([])
      setState('idle')
      return
    }

    setState('loading')
    setErrorMsg('')

    try {
      const res = await fetch(`/api/companies/search?q=${encodeURIComponent(q)}`)
      if (!res.ok) throw new Error('Search failed')
      const json = await res.json()
      setResults(json.companies ?? [])
      setState('done')
    } catch {
      setErrorMsg('Search temporarily unavailable. Please try again.')
      setState('error')
    }
  }, [])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value
    setQuery(val)

    // Debounce — wait 300ms after typing stops before searching
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => search(val), 300)
  }

  // Show featured companies when nothing is typed
  const showFeatured = query.length < 2
  const featuredCompanies: CompanyResult[] = [
    { slug: 'stripe',     name: 'Stripe',     industry: 'Fintech',          headquarters: 'San Francisco, CA', source: 'Greenhouse' },
    { slug: 'airbnb',     name: 'Airbnb',     industry: 'Travel & Tech',    headquarters: 'San Francisco, CA', source: 'Greenhouse' },
    { slug: 'figma',      name: 'Figma',      industry: 'Design Tools',     headquarters: 'San Francisco, CA', source: 'Greenhouse' },
    { slug: 'cloudflare', name: 'Cloudflare', industry: 'Infrastructure',   headquarters: 'San Francisco, CA', source: 'Greenhouse' },
    { slug: 'datadog',    name: 'Datadog',    industry: 'Observability',    headquarters: 'New York, NY',      source: 'Greenhouse' },
    { slug: 'coinbase',   name: 'Coinbase',   industry: 'Crypto',           headquarters: 'Remote',            source: 'Greenhouse' },
    { slug: 'lyft',       name: 'Lyft',       industry: 'Transportation',   headquarters: 'San Francisco, CA', source: 'Greenhouse' },
    { slug: 'duolingo',   name: 'Duolingo',   industry: 'EdTech',           headquarters: 'Pittsburgh, PA',    source: 'Greenhouse' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Hero section */}
      <div className="bg-white border-b border-gray-100">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12 text-center">
          <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            Find Your Dream Companies
          </h1>
          <p className="mt-3 text-lg text-gray-500">
            Search companies to explore real job listings, required skills, and career insights.
          </p>

          {/* Search bar */}
          <div className="mt-8 relative">
            <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center">
              {state === 'loading'
                ? <Spinner size="sm" />
                : <Search className="h-5 w-5 text-gray-400" />
              }
            </div>
            <input
              type="search"
              value={query}
              onChange={handleChange}
              placeholder="Search companies… e.g. Stripe, Airbnb, Figma"
              autoFocus
              className="w-full rounded-2xl border border-gray-200 bg-white pl-12 pr-5 py-4 text-base text-gray-900 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
            />
          </div>

          <p className="mt-3 text-xs text-gray-400">
            {`${32} companies available · sourced from Greenhouse and Lever`}
          </p>
        </div>
      </div>

      {/* Results */}
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">

        {/* Error */}
        {state === 'error' && (
          <ErrorMessage
            message={errorMsg}
            onRetry={() => search(query)}
            className="mb-6"
          />
        )}

        {/* Search results */}
        {!showFeatured && state !== 'error' && (
          <>
            {state === 'done' && results.length === 0 && (
              <EmptyState
                icon={Building2}
                title={`No companies found for "${query}"`}
                description="Try a different name. We currently support 32 verified companies."
              />
            )}
            {results.length > 0 && (
              <>
                <p className="mb-4 text-sm text-gray-500">
                  {results.length} result{results.length !== 1 ? 's' : ''} for &ldquo;{query}&rdquo;
                </p>
                <div className="space-y-3">
                  {results.map((company) => (
                    <CompanyCard
                      key={company.slug}
                      {...company}
                      initialSaved={savedSlugs.has(company.slug)}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {/* Featured companies (shown when no query) */}
        {showFeatured && (
          <>
            <h2 className="mb-4 text-sm font-semibold text-gray-500 uppercase tracking-wide">
              Featured Companies
            </h2>
            <div className="space-y-3">
              {featuredCompanies.map((company) => (
                <CompanyCard
                  key={company.slug}
                  {...company}
                  initialSaved={savedSlugs.has(company.slug)}
                />
              ))}
            </div>
            <p className="mt-6 text-center text-sm text-gray-400">
              Search above to find more companies
            </p>
          </>
        )}
      </div>
    </div>
  )
}
