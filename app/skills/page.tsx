'use client'

import { useState, useEffect } from 'react'
import { Target, RefreshCw, FileText } from 'lucide-react'
import Link from 'next/link'
import { SkillGapSummary } from '@/components/skills/SkillGapSummary'
import { MatchedSkillGroup, MissingSkillGroup } from '@/components/skills/SkillGroup'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import { AuthGuard } from '@/components/layout/AuthGuard'
import { createClient } from '@/lib/supabase/client'
import type { SkillGapResult } from '@/types/roadmap'
import type { ResumeAnalysis } from '@/types/resume'

interface SavedCompany {
  company_slug: string
  company_name: string
}

type PageState = 'loading' | 'no-resume' | 'ready' | 'computing' | 'done' | 'error'

export default function SkillsPage() {
  const [pageState, setPageState]         = useState<PageState>('loading')
  const [errorMsg, setErrorMsg]           = useState('')
  const [analysis, setAnalysis]           = useState<ResumeAnalysis | null>(null)
  const [gapResult, setGapResult]         = useState<SkillGapResult | null>(null)
  const [savedCompanies, setSavedCompanies] = useState<SavedCompany[]>([])
  const [targetCompanySlug, setTargetCompanySlug] = useState('')
  const [targetRole, setTargetRole]       = useState('')
  const [targetCompanyName, setTargetCompanyName] = useState('')

  // Load data on mount
  useEffect(() => {
    async function init() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Load saved companies
      const { data: companies } = await supabase
        .from('saved_companies')
        .select('company_slug, company_name')
        .eq('user_id', user.id)
        .order('company_name')
      setSavedCompanies(companies ?? [])

      // Load most recent active resume analysis
      const { data: resume } = await supabase
        .from('resume_uploads')
        .select('id')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .single()

      if (!resume) {
        setPageState('no-resume')
        return
      }

      const { data: latestAnalysis } = await supabase
        .from('resume_analyses')
        .select('*')
        .eq('user_id', user.id)
        .eq('resume_id', resume.id)
        .order('analyzed_at', { ascending: false })
        .limit(1)
        .single()

      if (!latestAnalysis) {
        setPageState('no-resume')
        return
      }

      setAnalysis(latestAnalysis as ResumeAnalysis)

      // Load most recent gap result
      const { data: latestGap } = await supabase
        .from('skill_gap_results')
        .select('*')
        .eq('user_id', user.id)
        .eq('analysis_id', latestAnalysis.id)
        .order('computed_at', { ascending: false })
        .limit(1)
        .single()

      if (latestGap) {
        setGapResult(latestGap as SkillGapResult)
        setTargetCompanySlug(latestGap.target_company_slug)
        setTargetRole(latestGap.target_role)
        const co = companies?.find(c => c.company_slug === latestGap.target_company_slug)
        setTargetCompanyName(co?.company_name ?? '')
        setPageState('done')
      } else {
        setPageState('ready')
      }
    }

    init()
  }, []) // eslint-disable-line

  async function computeGap() {
    if (!analysis || !targetCompanySlug || !targetRole.trim()) return

    setPageState('computing')
    setErrorMsg('')

    try {
      const res = await fetch('/api/skills/gap', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analysisId:        analysis.id,
          targetCompanySlug,
          targetRole:        targetRole.trim(),
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Gap computation failed')

      setGapResult(data.gapResult as SkillGapResult)
      const co = savedCompanies.find(c => c.company_slug === targetCompanySlug)
      setTargetCompanyName(co?.company_name ?? '')
      setPageState('done')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setPageState('error')
    }
  }

  function handleCompanyChange(slug: string) {
    setTargetCompanySlug(slug)
    const co = savedCompanies.find(c => c.company_slug === slug)
    setTargetCompanyName(co?.company_name ?? '')
  }

  const canCompute = !!analysis && !!targetCompanySlug && !!targetRole.trim()

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50">

        {/* Header */}
        <div className="bg-white border-b border-gray-100">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
            <h1 className="text-2xl font-bold text-gray-900">Skill Gap Analyzer</h1>
            <p className="mt-1 text-sm text-gray-500">
              Compare your resume skills against real job requirements to see exactly what to learn next.
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">

          {/* Loading */}
          {pageState === 'loading' && <Spinner fullPage size="lg" />}

          {/* No resume */}
          {pageState === 'no-resume' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
              <FileText className="mx-auto h-10 w-10 text-gray-300 mb-4" />
              <h2 className="text-base font-semibold text-gray-900 mb-1">
                No resume analysis found
              </h2>
              <p className="text-sm text-gray-500 mb-5">
                Upload and analyze your resume first to see your skill gaps.
              </p>
              <Link
                href="/resume"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                <FileText className="h-4 w-4" />
                Go to Resume Analyzer
              </Link>
            </div>
          )}

          {/* Target selector — shown when ready or done */}
          {(pageState === 'ready' || pageState === 'done' || pageState === 'error' || pageState === 'computing') && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4">
                <Target className="h-4 w-4 text-indigo-500" />
                <h2 className="text-sm font-semibold text-gray-900">Target Role</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={targetCompanySlug}
                  onChange={(e) => handleCompanyChange(e.target.value)}
                  disabled={pageState === 'computing'}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                >
                  <option value="">Select a saved company…</option>
                  {savedCompanies.map((c) => (
                    <option key={c.company_slug} value={c.company_slug}>
                      {c.company_name}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  disabled={pageState === 'computing'}
                  placeholder="e.g. Software Engineer"
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                />
              </div>

              {savedCompanies.length === 0 && (
                <p className="mt-2 text-xs text-amber-600">
                  No saved companies yet.{' '}
                  <Link href="/companies" className="underline hover:text-amber-800">
                    Search and save companies first.
                  </Link>
                </p>
              )}

              <button
                onClick={computeGap}
                disabled={!canCompute || pageState === 'computing'}
                className="mt-4 flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <RefreshCw className={`h-4 w-4 ${pageState === 'computing' ? 'animate-spin' : ''}`} />
                {pageState === 'computing'
                  ? 'Analyzing…'
                  : pageState === 'done'
                    ? 'Recompute Gap'
                    : 'Analyze Skill Gap'
                }
              </button>
            </div>
          )}

          {/* Computing */}
          {pageState === 'computing' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-10 text-center">
              <Spinner size="lg" />
              <p className="mt-4 text-sm text-gray-600">Computing your skill gap…</p>
            </div>
          )}

          {/* Error */}
          {pageState === 'error' && (
            <ErrorMessage message={errorMsg} onRetry={computeGap} />
          )}

          {/* Results */}
          {pageState === 'done' && gapResult && (
            <>
              <SkillGapSummary
                matchPercentage={gapResult.match_percentage}
                matchedCount={gapResult.matched_skills.length}
                missingCount={gapResult.missing_skills.length}
                totalCount={gapResult.matched_skills.length + gapResult.missing_skills.length}
                targetRole={gapResult.target_role}
                targetCompany={targetCompanyName}
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <MatchedSkillGroup skills={gapResult.matched_skills} />
                <MissingSkillGroup skills={gapResult.missing_skills} />
              </div>

              {gapResult.missing_skills.length > 0 && (
                <div className="bg-indigo-50 rounded-2xl border border-indigo-100 p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-indigo-900">
                      Ready to close these gaps?
                    </p>
                    <p className="text-xs text-indigo-600 mt-0.5">
                      Generate a personalized roadmap with free resources for every missing skill.
                    </p>
                  </div>
                  <Link
                    href="/roadmap"
                    className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                  >
                    View Roadmap →
                  </Link>
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </AuthGuard>
  )
}
