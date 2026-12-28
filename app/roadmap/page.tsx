'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { RefreshCw, Target, BarChart3 } from 'lucide-react'
import { RoadmapItem } from '@/components/roadmap/RoadmapItem'
import { RoadmapProgress, type RoadmapProgressData } from '@/components/roadmap/RoadmapProgress'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import { AuthGuard } from '@/components/layout/AuthGuard'
import { createClient } from '@/lib/supabase/client'
import type { RoadmapItem as RoadmapItemType, SkillPriority } from '@/types/roadmap'

type PageState = 'loading' | 'no-gap' | 'no-roadmap' | 'generating' | 'done' | 'error'

interface GapResultMeta {
  id: string
  target_role: string
  target_company_slug: string
}

interface SavedCompany {
  company_slug: string
  company_name: string
}

export default function RoadmapPage() {
  const [pageState, setPageState]         = useState<PageState>('loading')
  const [errorMsg, setErrorMsg]           = useState('')
  const [items, setItems]                 = useState<RoadmapItemType[]>([])
  const [gapResultId, setGapResultId]     = useState<string | null>(null)
  const [gapMeta, setGapMeta]             = useState<GapResultMeta | null>(null)
  const [companyName, setCompanyName]     = useState('')
  const [savedCompanies, setSavedCompanies] = useState<SavedCompany[]>([])

  // Load data on mount
  useEffect(() => {
    async function init() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Load saved companies (for name resolution)
      const { data: companies } = await supabase
        .from('saved_companies')
        .select('company_slug, company_name')
        .eq('user_id', user.id)
      setSavedCompanies(companies ?? [])

      // Load the most recent gap result
      const { data: latestGap } = await supabase
        .from('skill_gap_results')
        .select('id, target_role, target_company_slug')
        .eq('user_id', user.id)
        .order('computed_at', { ascending: false })
        .limit(1)
        .single()

      if (!latestGap) {
        setPageState('no-gap')
        return
      }

      setGapResultId(latestGap.id)
      setGapMeta(latestGap as GapResultMeta)
      const co = (companies ?? []).find(c => c.company_slug === latestGap.target_company_slug)
      setCompanyName(co?.company_name ?? '')

      // Load existing roadmap items for this gap result
      const { data: roadmapItems } = await supabase
        .from('roadmap_items')
        .select('*')
        .eq('user_id', user.id)
        .eq('gap_result_id', latestGap.id)
        .order('order_index', { ascending: true })

      if (roadmapItems && roadmapItems.length > 0) {
        setItems(roadmapItems as RoadmapItemType[])
        setPageState('done')
      } else {
        setPageState('no-roadmap')
      }
    }

    init()
  }, []) // eslint-disable-line

  // Generate a new roadmap via API
  const generateRoadmap = useCallback(async () => {
    if (!gapResultId) return

    setPageState('generating')
    setErrorMsg('')

    try {
      const res = await fetch('/api/roadmap/generate', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ gapResultId }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Roadmap generation failed')

      setItems(data.items as RoadmapItemType[])
      setPageState('done')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setPageState('error')
    }
  }, [gapResultId])

  // Handle a status change from a roadmap item — update local state so progress recomputes instantly
  const handleStatusChange = useCallback((itemId: string, newStatus: string) => {
    setItems(prev =>
      prev.map(item =>
        item.id === itemId ? { ...item, status: newStatus as RoadmapItemType['status'] } : item
      )
    )
  }, [])

  // Compute progress from current items
  const progressData: RoadmapProgressData = {
    total:      items.length,
    completed: items.filter(i => i.status === 'completed').length,
    inProgress: items.filter(i => i.status === 'in_progress').length,
    notStarted: items.filter(i => i.status === 'not_started').length,
  }

  const remainingByPriority: Partial<Record<SkillPriority, number>> = {
    critical:     items.filter(i => i.priority === 'critical' && i.status !== 'completed').length,
    important:    items.filter(i => i.priority === 'important' && i.status !== 'completed').length,
    nice_to_have: items.filter(i => i.priority === 'nice_to_have' && i.status !== 'completed').length,
  }

  // Group items by priority section for display
  const prioritySections: { key: SkillPriority; label: string }[] = [
    { key: 'critical',     label: 'Critical Skills' },
    { key: 'important',    label: 'Important Skills' },
    { key: 'nice_to_have', label: 'Nice to Have' },
  ]

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50">

        {/* Header */}
        <div className="bg-white border-b border-gray-100">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
            <h1 className="text-2xl font-bold text-gray-900">Your Career Roadmap</h1>
            <p className="mt-1 text-sm text-gray-500">
              A personalized learning plan with free resources for every skill gap.
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">

          {/* Loading */}
          {pageState === 'loading' && <Spinner fullPage size="lg" />}

          {/* No gap result */}
          {pageState === 'no-gap' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
              <BarChart3 className="mx-auto h-10 w-10 text-gray-300 mb-4" />
              <h2 className="text-base font-semibold text-gray-900 mb-1">
                No skill gap analysis found
              </h2>
              <p className="text-sm text-gray-500 mb-5">
                Run the Skill Gap Analyzer first — your roadmap is generated from your missing skills.
              </p>
              <Link
                href="/skills"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                <Target className="h-4 w-4" />
                Go to Skill Gap Analyzer
              </Link>
            </div>
          )}

          {/* No roadmap yet — offer generation */}
          {pageState === 'no-roadmap' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
              <Target className="mx-auto h-10 w-10 text-indigo-300 mb-4" />
              <h2 className="text-base font-semibold text-gray-900 mb-1">
                Ready to generate your roadmap
              </h2>
              <p className="text-sm text-gray-500 mb-5">
                {gapMeta && (
                  <>
                    Target: <span className="font-medium text-gray-700">{gapMeta.target_role}</span>
                    {companyName && <> at <span className="font-medium text-gray-700">{companyName}</span></>}
                  </>
                )}
              </p>
              <button
                onClick={generateRoadmap}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                Generate my roadmap
              </button>
              <p className="mt-3 text-xs text-gray-400">
                Takes 15–30 seconds · only free resources included
              </p>
            </div>
          )}

          {/* Generating */}
          {pageState === 'generating' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
              <Spinner size="lg" />
              <p className="mt-4 text-sm font-medium text-gray-700">Generating your roadmap…</p>
              <p className="mt-1 text-xs text-gray-400">Finding free resources for each missing skill</p>
            </div>
          )}

          {/* Error */}
          {pageState === 'error' && (
            <ErrorMessage message={errorMsg} onRetry={generateRoadmap} />
          )}

          {/* Done — show roadmap */}
          {pageState === 'done' && items.length > 0 && (
            <>
              {/* Target context + regenerate */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-4">
                <div className="flex items-center gap-2 text-sm">
                  <Target className="h-4 w-4 text-indigo-500 shrink-0" />
                  {gapMeta && (
                    <span className="text-gray-600">
                      For <span className="font-medium text-gray-900">{gapMeta.target_role}</span>
                      {companyName && <> at <span className="font-medium text-gray-900">{companyName}</span></>}
                    </span>
                  )}
                </div>
                <button
                  onClick={generateRoadmap}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate roadmap
                </button>
              </div>

              {/* Progress */}
              <RoadmapProgress data={progressData} remainingByPriority={remainingByPriority} />

              {/* Roadmap items grouped by priority */}
              <div className="space-y-6">
                {prioritySections.map(({ key, label }) => {
                  const sectionItems = items.filter(i => i.priority === key)
                  if (sectionItems.length === 0) return null
                  return (
                    <div key={key}>
                      <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                        {label}
                        <span className="ml-2 text-xs font-normal text-gray-400 normal-case">
                          ({sectionItems.length} skill{sectionItems.length !== 1 ? 's' : ''})
                        </span>
                      </h2>
                      <div className="space-y-3">
                        {sectionItems.map(item => (
                          <RoadmapItem key={item.id} item={item} onStatusChange={handleStatusChange} />
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>

              <p className="text-center text-xs text-gray-400">
                Roadmap items are AI-generated from your skill gap results · all resources are free
              </p>
            </>
          )}

        </div>
      </div>
    </AuthGuard>
  )
}
