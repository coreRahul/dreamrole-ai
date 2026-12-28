import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ExternalLink, Briefcase } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getJobsForCompany } from '@/lib/jobs/fetcher'
import { CompanyAvatar } from '@/components/company/CompanyAvatar'
import { CompanySaveButton } from '@/components/company/CompanySaveButton'
import { JobCard } from '@/components/job/JobCard'
import { EmptyState } from '@/components/ui/EmptyState'

// This page reads cookies (auth state) and queries the database per request —
// it must render dynamically, never statically prerendered.
export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function CompanyProfilePage({ params }: PageProps) {
  const { slug } = await params
  const supabase  = await createClient()

  // Load company mapping
  const { data: mapping } = await supabase
    .from('company_job_board_mappings')
    .select('company_slug, company_name, greenhouse_slug, lever_slug')
    .eq('company_slug', slug)
    .single()

  if (!mapping) notFound()

  // Check if logged-in user has saved this company
  const { data: { user } } = await supabase.auth.getUser()
  let isSaved = false
  if (user) {
    const { data: saved } = await supabase
      .from('saved_companies')
      .select('id')
      .eq('user_id', user.id)
      .eq('company_slug', slug)
      .maybeSingle()
    isSaved = !!saved
  }

  // Fetch real job listings
  const { jobs, message } = await getJobsForCompany(slug)

  const sourceName = mapping.greenhouse_slug ? 'Greenhouse' : 'Lever'
  const boardUrl   = mapping.greenhouse_slug
    ? `https://boards.greenhouse.io/${mapping.greenhouse_slug}`
    : `https://jobs.lever.co/${mapping.lever_slug}`

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">

        {/* Back */}
        <Link
          href="/companies"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Companies
        </Link>

        {/* Company header */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
          <div className="flex items-start gap-5">
            <CompanyAvatar companyName={mapping.company_name} size="xl" />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{mapping.company_name}</h1>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      Source: {sourceName}
                    </span>
                    <a
                      href={boardUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-indigo-600 transition-colors"
                    >
                      View on {sourceName}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <CompanySaveButton
                  slug={slug}
                  companyName={mapping.company_name}
                  initialSaved={isSaved}
                  requiresAuth={!user}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Job listings */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Open Roles
              {jobs.length > 0 && (
                <span className="ml-2 text-sm font-normal text-gray-500">
                  ({jobs.length})
                </span>
              )}
            </h2>
            <p className="text-xs text-gray-400">Source: {sourceName} · refreshed every 6 hours</p>
          </div>

          {jobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={`No listings found for ${mapping.company_name}`}
              description={message ?? `We couldn't find open roles on ${sourceName} for this company right now.`}
              action={
                <a
                  href={boardUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                >
                  Check {sourceName} directly
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              }
            />
          ) : (
            <div className="space-y-4">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
