'use client'

import { useState, useEffect } from 'react'
import { RefreshCw, Target } from 'lucide-react'
import { ResumeUpload } from '@/components/resume/ResumeUpload'
import { ResumeScore } from '@/components/resume/ResumeScore'
import { ResumeFeedback } from '@/components/resume/ResumeFeedback'
import { Spinner } from '@/components/ui/Spinner'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import { AuthGuard } from '@/components/layout/AuthGuard'
import { createClient } from '@/lib/supabase/client'
import type { ResumeAnalysis } from '@/types/resume'

type PageState = 'upload' | 'analyzing' | 'done' | 'error'

interface SavedCompany {
  company_slug: string
  company_name: string
}

export default function ResumePage() {
  const [pageState, setPageState]         = useState<PageState>('upload')
  const [resumeId, setResumeId]           = useState<string | null>(null)
  const [fileName, setFileName]           = useState('')
  const [analysis, setAnalysis]           = useState<ResumeAnalysis | null>(null)
  const [errorMsg, setErrorMsg]           = useState('')
  const [targetCompanySlug, setTargetCompanySlug] = useState('')
  const [targetRole, setTargetRole]       = useState('')
  const [savedCompanies, setSavedCompanies] = useState<SavedCompany[]>([])

  // Load user's saved companies for the target selector
  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      const { data: companies } = await supabase
        .from('saved_companies')
        .select('company_slug, company_name')
        .eq('user_id', data.user.id)
        .order('company_name')
      if (companies) setSavedCompanies(companies)
    })
  }, []) // eslint-disable-line

  // Check for existing active resume on mount
  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      const { data: resume } = await supabase
        .from('resume_uploads')
        .select('id, file_name')
        .eq('user_id', data.user.id)
        .eq('is_active', true)
        .single()
      if (resume) {
        setResumeId(resume.id)
        setFileName(resume.file_name)
        // Load most recent analysis if exists
        const { data: latestAnalysis } = await supabase
          .from('resume_analyses')
          .select('*')
          .eq('user_id', data.user.id)
          .eq('resume_id', resume.id)
          .order('analyzed_at', { ascending: false })
          .limit(1)
          .single()
        if (latestAnalysis) {
          setAnalysis(latestAnalysis as ResumeAnalysis)
          setTargetRole(latestAnalysis.target_role ?? '')
          setTargetCompanySlug(latestAnalysis.target_company_slug ?? '')
          setPageState('done')
        } else {
          setPageState('upload')
        }
      }
    })
  }, []) // eslint-disable-line

  async function runAnalysis(id: string) {
    setPageState('analyzing')
    setErrorMsg('')

    try {
      const res = await fetch('/api/resume/analyze', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeId:          id,
          targetRole:        targetRole || undefined,
          targetCompanySlug: targetCompanySlug || undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error ?? 'Analysis failed')
      }

      setAnalysis(data.analysis as ResumeAnalysis)
      setPageState('done')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Analysis failed. Please try again.'
      setErrorMsg(msg)
      setPageState('error')
    }
  }

  function handleUploadComplete(id: string, name: string) {
    setResumeId(id)
    setFileName(name)
    setAnalysis(null)
    // Auto-analyze after upload
    runAnalysis(id)
  }

  function handleReanalyze() {
    if (resumeId) runAnalysis(resumeId)
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50">

        {/* Page header */}
        <div className="bg-white border-b border-gray-100">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
            <h1 className="text-2xl font-bold text-gray-900">Resume Analyzer</h1>
            <p className="mt-1 text-sm text-gray-500">
              Upload your resume to get AI-powered feedback and a skill match score for your target role.
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Left column — upload + target */}
            <div className="space-y-5">

              {/* Upload area */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <h2 className="text-sm font-semibold text-gray-900 mb-4">Your Resume</h2>

                {pageState === 'done' && fileName ? (
                  <div className="rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3 mb-4">
                    <p className="text-xs font-medium text-indigo-700 truncate">{fileName}</p>
                    <p className="text-xs text-indigo-500 mt-0.5">Currently active</p>
                  </div>
                ) : null}

                <ResumeUpload onUploadComplete={handleUploadComplete} />
              </div>

              {/* Target role selector */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Target className="h-4 w-4 text-indigo-500" />
                  <h2 className="text-sm font-semibold text-gray-900">Target Role (optional)</h2>
                </div>
                <p className="text-xs text-gray-500 mb-3">
                  Set a target to get role-specific feedback and a skill match score.
                </p>

                <div className="space-y-3">
                  <select
                    value={targetCompanySlug}
                    onChange={(e) => setTargetCompanySlug(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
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
                    placeholder="e.g. Software Engineer, Product Manager"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />

                  {resumeId && pageState === 'done' && (
                    <button
                      onClick={handleReanalyze}
                      className="w-full flex items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Re-analyze with this target
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right column — results */}
            <div className="lg:col-span-2 space-y-5">

              {/* Analyzing spinner */}
              {pageState === 'analyzing' && (
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
                  <Spinner size="lg" />
                  <p className="mt-4 text-sm font-medium text-gray-700">Analyzing your resume…</p>
                  <p className="mt-1 text-xs text-gray-400">This usually takes 15–30 seconds</p>
                </div>
              )}

              {/* Error */}
              {pageState === 'error' && (
                <ErrorMessage
                  message={errorMsg}
                  onRetry={resumeId ? handleReanalyze : undefined}
                />
              )}

              {/* Upload prompt */}
              {pageState === 'upload' && (
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
                  <p className="text-sm text-gray-500">
                    Upload your resume to see your analysis here.
                  </p>
                </div>
              )}

              {/* Results */}
              {pageState === 'done' && analysis && (
                <>
                  <ResumeScore
                    scoreCompleteness={analysis.score_completeness}
                    scoreSkillMatch={analysis.score_skill_match}
                    scorePresentation={analysis.score_presentation}
                    targetRole={analysis.target_role}
                    targetCompany={
                      savedCompanies.find(c => c.company_slug === analysis.target_company_slug)?.company_name ?? null
                    }
                  />
                  <ResumeFeedback analysis={analysis} />
                </>
              )}

            </div>
          </div>
        </div>
      </div>
    </AuthGuard>
  )
}
