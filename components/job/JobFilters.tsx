'use client'

import type { JobSource } from '@/types/job'

export interface JobFilterState {
  source: JobSource | ''
  work_arrangement: 'remote' | 'hybrid' | 'onsite' | ''
  query: string
}

interface JobFiltersProps {
  filters: JobFilterState
  onChange: (filters: JobFilterState) => void
  totalCount: number
}

export function JobFilters({ filters, onChange, totalCount }: JobFiltersProps) {
  function update(partial: Partial<JobFilterState>) {
    onChange({ ...filters, ...partial })
  }

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      {/* Search */}
      <input
        type="search"
        placeholder="Search job titles…"
        value={filters.query}
        onChange={(e) => update({ query: e.target.value })}
        className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      />

      {/* Source filter */}
      <select
        value={filters.source}
        onChange={(e) => update({ source: e.target.value as JobSource | '' })}
        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      >
        <option value="">All sources</option>
        <option value="greenhouse">Greenhouse</option>
        <option value="lever">Lever</option>
        <option value="arbeitnow">Arbeitnow</option>
      </select>

      {/* Work arrangement filter */}
      <select
        value={filters.work_arrangement}
        onChange={(e) => update({ work_arrangement: e.target.value as 'remote' | 'hybrid' | 'onsite' | '' })}
        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      >
        <option value="">All arrangements</option>
        <option value="remote">Remote</option>
        <option value="hybrid">Hybrid</option>
        <option value="onsite">On-site</option>
      </select>

      {/* Count */}
      <div className="flex items-center px-3 text-sm text-gray-500 whitespace-nowrap">
        {totalCount} {totalCount === 1 ? 'job' : 'jobs'}
      </div>
    </div>
  )
}
