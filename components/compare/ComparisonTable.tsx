import { ExternalLink, MapPin, Briefcase, Banknote, Clock, Layers } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { CompanyAvatar } from '@/components/company/CompanyAvatar'
import { displayValue } from '@/lib/jobs/normalizer'
import type { CompanyComparisonData } from '@/types/company'

interface ComparisonTableProps {
  companies: CompanyComparisonData[]
  role: string
}

type RowKey = 'required_skills' | 'experience_level' | 'salary' | 'location' | 'work_arrangement'

const ROWS: { key: RowKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'required_skills', label: 'Required Skills', icon: Layers },
  { key: 'experience_level', label: 'Experience Level', icon: Clock },
  { key: 'salary',           label: 'Salary',           icon: Banknote },
  { key: 'location',         label: 'Location',         icon: MapPin },
  { key: 'work_arrangement', label: 'Work Arrangement', icon: Briefcase },
]

/**
 * Compares skills across companies:
 * - Unique to ONE company → highlighted yellow (this company requires it, others don't)
 * - Shared across companies → normal styling
 */
function getSkillHighlightClass(skill: string, companies: CompanyComparisonData[]): string {
  const companiesWithSkill = companies.filter((c) =>
    c.required_skills.some(
      (s) => s.toLowerCase().trim() === skill.toLowerCase().trim()
    )
  ).length

  // Required by only one of the compared companies — highlight it
  if (companiesWithSkill === 1) return 'bg-yellow-100 text-yellow-900 ring-1 ring-yellow-300'
  return 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100'
}

function SkillCell({ company, companies }: { company: CompanyComparisonData; companies: CompanyComparisonData[] }) {
  if (company.required_skills.length === 0) {
    return <p className="text-sm italic text-gray-400">No skills extracted</p>
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {company.required_skills.slice(0, 12).map((skill) => (
        <span
          key={skill}
          className={cn(
            'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
            getSkillHighlightClass(skill, companies)
          )}
        >
          {skill}
        </span>
      ))}
      {company.required_skills.length > 12 && (
        <span className="text-xs text-gray-400 self-center">
          +{company.required_skills.length - 12} more
        </span>
      )}
    </div>
  )
}

export function ComparisonTable({ companies, role }: ComparisonTableProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">

      {/* Table header row — company names as columns */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">

          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="w-40 shrink-0 px-4 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Compare as<br />
                <span className="font-normal normal-case text-gray-400">{role}</span>
              </th>
              {companies.map((c) => (
                <th key={c.company_slug} className="px-4 py-4 text-left min-w-[220px]">
                  <div className="flex items-center gap-2.5">
                    <CompanyAvatar companyName={c.company_name} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{c.company_name}</p>
                      <p className="text-xs text-gray-400">
                        {c.listing_count} listing{c.listing_count !== 1 ? 's' : ''} analyzed
                      </p>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {ROWS.map(({ key, label, icon: Icon }, rowIdx) => (
              <tr
                key={key}
                className={cn(rowIdx % 2 === 1 && 'bg-gray-50/50', 'border-b border-gray-100 last:border-0')}
              >
                {/* Row label */}
                <td className="px-4 py-4 align-top">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-gray-400 shrink-0" />
                    <span className="text-xs font-semibold text-gray-600">{label}</span>
                  </div>
                </td>

                {/* One cell per company */}
                {companies.map((c) => (
                  <td key={c.company_slug} className="px-4 py-4 align-top">
                    {key === 'required_skills' ? (
                      <SkillCell company={c} companies={companies} />
                    ) : key === 'work_arrangement' ? (
                      c.work_arrangement ? (
                        <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700 capitalize">
                          {c.work_arrangement}
                        </span>
                      ) : (
                        <p className="text-sm italic text-gray-400">Not disclosed</p>
                      )
                    ) : (
                      <p className={cn(
                        'text-sm',
                        key === 'salary' && !c.salary ? 'italic text-gray-400' : 'text-gray-700'
                      )}>
                        {key === 'experience_level' || key === 'salary' || key === 'location'
                          ? displayValue(c[key] as string | null)
                          : '—'}
                      </p>
                    )}
                  </td>
                ))}
              </tr>
            ))}

            {/* Source links row */}
            <tr className="border-t border-gray-200 bg-gray-50/50">
              <td className="px-4 py-4 align-top">
                <span className="text-xs font-semibold text-gray-600">Sources</span>
              </td>
              {companies.map((c) => (
                <td key={c.company_slug} className="px-4 py-4 align-top">
                  <div className="space-y-1">
                    {c.source_urls.slice(0, 3).map((url, i) => (
                      <a
                        key={i}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 transition-colors truncate"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate">Listing {i + 1}</span>
                      </a>
                    ))}
                    {c.source_urls.length > 3 && (
                      <p className="text-xs text-gray-400">
                        +{c.source_urls.length - 3} more source listings
                      </p>
                    )}
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 flex flex-wrap items-center gap-4">
        <span className="flex items-center gap-1.5 text-xs text-gray-500">
          <span className="h-3 w-3 rounded-full bg-yellow-200 ring-1 ring-yellow-400" />
          Unique to one company
        </span>
        <span className="flex items-center gap-1.5 text-xs text-gray-500">
          <span className="h-3 w-3 rounded-full bg-indigo-100 ring-1 ring-indigo-200" />
          Shared across companies
        </span>
        <span className="text-xs text-gray-400">
          All values come from real listings · missing data shows &ldquo;Not disclosed&rdquo;
        </span>
      </div>
    </div>
  )
}
