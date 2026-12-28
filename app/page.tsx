import Link from 'next/link'
import {
  Search, FileText, BarChart3, Map, GitCompareArrows, GraduationCap,
  ArrowRight, CheckCircle2, Building2, Briefcase,
} from 'lucide-react'

const FEATURES = [
  {
    icon: Search,
    title: 'Company Explorer',
    description: 'Search and save your dream companies — see their live, real job openings.',
  },
  {
    icon: Briefcase,
    title: 'Job Intelligence',
    description: 'Real listings from Greenhouse and Lever, broken down by skills and requirements.',
  },
  {
    icon: FileText,
    title: 'AI Resume Analyzer',
    description: 'Upload your resume and get role-specific scores and actionable feedback.',
  },
  {
    icon: BarChart3,
    title: 'Skill Gap Analyzer',
    description: 'See exactly which skills you have and which ones your target role demands.',
  },
  {
    icon: GraduationCap,
    title: 'Career Roadmap',
    description: 'A personalized learning plan using only free resources — never paywalls.',
  },
  {
    icon: GitCompareArrows,
    title: 'Company Comparison',
    description: 'Compare dream companies side by side for the same role before you apply.',
  },
]

const STEPS = [
  {
    number: '1',
    title: 'Find your dream companies',
    description: 'Search real companies and save the ones you want to work at.',
  },
  {
    number: '2',
    title: 'Analyze your resume',
    description: 'Upload your resume and let AI compare it against real job requirements.',
  },
  {
    number: '3',
    title: 'Follow your roadmap',
    description: 'Close your skill gaps with a step-by-step plan of free resources.',
  },
]

export default function HomePage() {
  return (
    <div className="bg-white">

      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50 via-white to-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28 text-center">

          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100 px-4 py-1.5 text-xs font-medium text-indigo-700 mb-6">
            <Map className="h-3.5 w-3.5" />
            Powered by real job data — never invented listings
          </div>

          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            Know exactly what your{' '}
            <span className="text-indigo-600">dream company</span>{' '}
            is looking for
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-500 leading-relaxed">
            DreamRole AI analyzes real job listings from your target companies,
            compares them to your resume, and builds you a personalized learning
            roadmap to close the gap — all with free tools and free resources.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/auth/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 hover:shadow-indigo-700/30 transition-all"
            >
              Get started free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/companies"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-8 py-3.5 text-base font-semibold text-gray-700 hover:border-indigo-300 hover:text-indigo-600 transition-all"
            >
              <Building2 className="h-4 w-4" />
              Explore companies
            </Link>
          </div>

          <p className="mt-4 text-xs text-gray-400">
            Free forever · no credit card required
          </p>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────── */}
      <section className="border-t border-gray-100 bg-gray-50/50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-20">

          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-gray-900">
              Everything you need to land the role
            </h2>
            <p className="mt-3 text-base text-gray-500 max-w-xl mx-auto">
              Six tools that work together — from discovering companies to mastering the exact skills they require.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group rounded-2xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 group-hover:bg-indigo-600 transition-colors">
                  <Icon className="h-5 w-5 text-indigo-600 group-hover:text-white transition-colors" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-gray-900">{title}</h3>
                <p className="mt-1.5 text-sm text-gray-500 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────── */}
      <section className="border-t border-gray-100 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-20">

          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-gray-900">How it works</h2>
            <p className="mt-3 text-base text-gray-500">Three steps from dream to ready.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((step) => (
              <div key={step.number} className="relative text-center md:text-left">
                {/* Connector line on desktop */}
                <div className="hidden md:block absolute top-6 left-[calc(100%+1rem)] w-[calc(2rem)] border-t-2 border-dashed border-gray-200 last:hidden" />

                <div className="mx-auto md:mx-0 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-lg shadow-indigo-600/25">
                  {step.number}
                </div>
                <h3 className="mt-4 text-base font-semibold text-gray-900">{step.title}</h3>
                <p className="mt-1.5 text-sm text-gray-500 leading-relaxed max-w-xs md:max-w-none">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Data honesty ────────────────────────────────── */}
      <section className="border-t border-gray-100 bg-gray-900">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 text-center md:text-left">
            {[
              { title: 'Real listings only', text: 'Every job comes from official Greenhouse and Lever career pages — nothing invented, nothing scraped.' },
              { title: 'Honest salary data', text: 'Salary figures appear only when a company discloses them. Otherwise we say "Not disclosed" — never a guess.' },
              { title: 'Free resources always', text: 'Your roadmap recommends only genuinely free learning: freeCodeCamp, official docs, MDN, YouTube.' },
            ].map(({ title, text }) => (
              <div key={title}>
                <CheckCircle2 className="mx-auto md:mx-0 h-6 w-6 text-green-400 mb-3" />
                <h3 className="text-sm font-semibold text-white">{title}</h3>
                <p className="mt-1.5 text-sm text-gray-400 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ───────────────────────────────────── */}
      <section className="bg-white border-t border-gray-100">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-20 text-center">
          <h2 className="text-3xl font-bold text-gray-900">
            Your dream role is closer than you think
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-gray-500">
            Join students who stopped guessing what companies want — and started
            learning exactly what it takes.
          </p>
          <Link
            href="/auth/signup"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 hover:shadow-indigo-700/30 transition-all"
          >
            Create your free account
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  )
}
