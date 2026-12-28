'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Building2, FileText, BarChart3, Target, Upload,
  Briefcase, TrendingUp, ChevronRight,
} from 'lucide-react'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import { AuthGuard } from '@/components/layout/AuthGuard'
import { CompanyAvatar } from '@/components/company/CompanyAvatar'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils/cn'
import type { RoadmapItem as RoadmapItemType, SkillGapResult } from '@/types/roadmap'
import type { ResumeAnalysis } from '@/types/resume'

interface SavedCompany {
  company_slug: string
  company_name: string
}

interface DashboardData {
  userName:        string | null
  savedCompanies:  SavedCompany[]
  hasResume:       boolean
  analysis:        ResumeAnalysis | null
  gapResult:       SkillGapResult | null
  roadmapItems:    RoadmapItemType[]
}

export default function DashboardPage() {
  const [loading, setLoading]       = useState(true)
  const [errorMsg, setErrorMsg]     = useState('')
  const [data, setData]             = useState<DashboardData>({
    userName:       null,
    savedCompanies: [],
    hasResume:      false,
    analysis:       null,
    gapResult:      null,
    roadmapItems:   [],
  })

  useEffect(() => {
    async function load() {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        // Parallel loads for speed
        const [
          profileRes,
          companiesRes,
          resumeRes,
        ] = await Promise.all([
          supabase.from('profiles').select('full_name').eq('id', user.id).single(),
          supabase.from('saved_companies')
            .select('company_slug, company_name')
            .eq('user_id', user.id)
            .order('company_name'),
          supabase.from('resume_uploads')
            .select('id')
            .eq('user_id', user.id)
            .eq('is_active', true)
            .single(),
        ])

        const hasResume = !!resumeRes.data

        // Load latest analysis (only if a resume exists)
        let analysis: ResumeAnalysis | null = null
        if (hasResume) {
          const { data: latestAnalysis } = await supabase
            .from('resume_analyses')
            .select('*')
            .eq('user_id', user.id)
            .eq('resume_id', resumeRes.data!.id)
            .order('analyzed_at', { ascending: false })
            .limit(1)
            .single()
          analysis = (latestAnalysis as ResumeAnalysis) ?? null
        }

        // Load latest gap result
        let gapResult: SkillGapResult | null = null
        const { data: latestGap } = await supabase
          .from('skill_gap_results')
          .select('*')
          .eq('user_id', user.id)
          .order('computed_at', { ascending: false })
          .limit(1)
          .single()
        gapResult = (latestGap as SkillGapResult) ?? null

        // Load roadmap items for the latest gap result
        let roadmapItems: RoadmapItemType[] = []
        if (gapResult) {
          const { data: items } = await supabase
            .from('roadmap_items')
            .select('*')
            .eq('user_id', user.id)
            .eq('gap_result_id', gapResult.id)
            .order('order_index', { ascending: true })
          roadmapItems = (items ?? []) as RoadmapItemType[]
        }

        setData({
          userName:       profileRes.data?.full_name ?? null,
          savedCompanies: (companiesRes.data ?? []) as SavedCompany[],
          hasResume,
          analysis,
          gapResult,
          roadmapItems,
        })
      } catch {
        setErrorMsg('Could not load your dashboard data. Please refresh the page.')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, []) // eslint-disable-line

  // Derived roadmap progress
  const total     = data.roadmapItems.length
  const completed = data.roadmapItems.filter(i => i.status === 'completed').length
  const roadmapPct = total === 0 ? 0 : Math.round((completed / total) * 100)

  const matchPct = data.gapResult?.match_percentage ?? null

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50">

        {/* Header */}
        <div className="bg-white border-b border-gray-100">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
            <h1 className="text-2xl font-bold text-gray-900">
              {data.userName ? `Welcome back, ${data.userName.split(' ')[0]}` : 'Your Dashboard'}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Your saved companies, resume status, skill match, and learning progress — all in one place.
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">

          {/* Loading */}
          {loading && <Spinner fullPage size="lg" />}

          {/* Error */}
          {!loading && errorMsg && <ErrorMessage message={errorMsg} />}

          {!loading && !errorMsg && (

            <>
              {/* Quick actions */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Link
                  href="/companies"
                  className="flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-4 hover:border-indigo-300 hover:shadow-sm transition-all"
                >
                  <Building2 className="h-5 w-5 text-indigo-500" />
                  <span className="text-xs font-semibold text-gray-700">Find Companies</span>
                </Link>
                <Link
                  href="/jobs"
                  className="flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-4 hover:border-indigo-300 hover:shadow-sm transition-all"
                >
                  <Briefcase className="h-5 w-5 text-indigo-500" />
                  <span className="text-xs font-semibold text-gray-700">Browse Jobs</span>
                </Link>
                <Link
                  href="/resume"
                  className="flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-4 hover:border-indigo-300 hover:shadow-sm transition-all"
                >
                  <Upload className="h-5 w-5 text-indigo-500" />
                  <span className="text-xs font-semibold text-gray-700">
                    {data.hasResume ? 'Update Resume' : 'Upload Resume'}
                  </span>
                </Link>
                <Link
                  href="/roadmap"
                  className="flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-4 hover:border-indigo-300 hover:shadow-sm transition-all"
                >
                  <Target className="h-5 w-5 text-indigo-500" />
                  <span className="text-xs font-semibold text-gray-700">My Roadmap</span>
                </Link>
              </div>

              {/* Saved companies */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-gray-900">Saved Companies</h2>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">
                    {data.savedCompanies.length}
                  </span>
                </div>

                {data.savedCompanies.length === 0 ? (
                  <EmptyState
                    icon={Building2}
                    title="No saved companies yet"
                    description="Search for your dream companies and save them to track them here."
                    action={
                      <Link href="/companies" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors">
                        Find companies <ChevronRight className="h-4 w-4" />
                      </Link>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {data.savedCompanies.map((c) => (
                      <Link
                        key={c.company_slug}
                        href={`/companies/${c.company_slug}`}
                        className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 hover:border-indigo-200 hover:bg-indigo-50/40 transition-all group"
                      >
                        <CompanyAvatar companyName={c.company_name} size="xs" />
                        <span className="flex-1 text-sm font-medium text-gray-800 truncate group-hover:text-indigo-700 transition-colors">
                          {c.company_name}
                        </span>
                        <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-indigo-400 shrink-0" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Stats row — resume, skill match, roadmap progress */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                {/* Resume status */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="h-4 w-4 text-indigo-500" />
                    <h3 className="text-sm font-semibold text-gray-900">Resume</h3>
                  </div>
                  {data.analysis ? (
                    <>
                      <p className="text-3xl font-bold text-indigo-600">
                        {data.analysis.score_completeness}
                        <span className="text-base font-normal text-gray-400">/100</span>
                      </p>
                      <p className="mt-1 text-xs text-gray-500">Completeness score</p>
                      <Link href="/resume" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
                        View analysis <ChevronRight className="h-3 w-3" />
                      </Link>
                    </>
                  ) : data.hasResume ? (
                    <>
                      <p className="text-sm text-gray-500">Resume uploaded</p>
                      <p className="text-xs text-gray-400 mt-0.5">Not analyzed yet</p>
                      <Link href="/resume" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
                        Run analysis <ChevronRight className="h-3 w-3" />
                      </Link>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-gray-500">No resume uploaded</p>
                      <Link href="/resume" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
                        Upload now <ChevronRight className="h-3 w-3" />
                      </Link>
                    </>
                  )}
                </div>

                {/* Skill match */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <BarChart3 className="h-4 w-4 text-indigo-500" />
                    <h3 className="text-sm font-semibold text-gray-900">Skill Match</h3>
                  </div>
                  {matchPct !== null ? (
                    <>
                      <p className={cn(
                        'text-3xl font-bold',
                        matchPct >= 70 ? 'text-green-600'
                        : matchPct >= 40 ? 'text-amber-500'
                        : 'text-red-500'
                      )}>
                        {matchPct}%
                      </p>
                      <p className="mt-1 text-xs text-gray-500 truncate">
                        {data.gapResult!.target_role}
                      </p>
                      <Link href="/skills" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
                        View gaps <ChevronRight className="h-3 w-3" />
                      </Link>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-gray-500">Not computed yet</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {data.analysis ? 'Run the Skill Gap Analyzer' : 'Analyze your resume first'}
                      </p>
                      <Link href="/skills" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
                        Compute match <ChevronRight className="h-3 w-3" />
                      </Link>
                    </>
                  )}
                </div>

                {/* Roadmap progress */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="h-4 w-4 text-indigo-500" />
                    <h3 className="text-sm font-semibold text-gray-900">Roadmap</h3>
                  </div>
                  {total > 0 ? (
                    <>
                      <p className="text-3xl font-bold text-indigo-600">{roadmapPct}%</p>
                      <p className="mt-1 text-xs text-gray-500">
                        {completed} of {total} skills completed
                      </p>
                      <div className="mt-3 h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-700',
                            roadmapPct === 100 ? 'bg-green-500' : 'bg-indigo-500'
                          )}
                          style={{ width: `${roadmapPct}%` }}
                        />
                      </div>
                      <Link href="/roadmap" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
                        Continue learning <ChevronRight className="h-3 w-3" />
                      </Link>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-gray-500">No roadmap yet</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {data.gapResult ? 'Generate one now' : 'Run Skill Gap Analyzer first'}
                      </p>
                      <Link href="/roadmap" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
                        Get started <ChevronRight className="h-3 w-3" />
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Next-step hint banner */}
              <div className="rounded-2xl bg-indigo-50 border border-indigo-100 px-5 py-4">
                <p className="text-sm text-indigo-900">
                  {!data.hasResume
                    ? 'Next step: upload your resume to unlock AI analysis and skill matching.'
                    : !data.analysis
                      ? 'Next step: analyze your resume to get scores and feedback.'
                      : !data.gapResult
                        ? 'Next step: run the Skill Gap Analyzer against a target company and role.'
                        : total === 0
                          ? 'Next step: generate your personalized learning roadmap.'
                          : completed < total
                            ? 'Next step: continue working through your roadmap — every completed skill brings you closer to your dream role.'
                            : 'All done — your roadmap is complete. Time to apply!'}
                </p>
              </div>
            </>
          )}

        </div>
      </div>
    </AuthGuard>
  )
}
