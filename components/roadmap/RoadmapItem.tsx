'use client'

import { useState } from 'react'
import { Clock, ChevronDown, ChevronUp, ExternalLink, CheckCircle, Circle, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import type { RoadmapItem as RoadmapItemType, RoadmapStatus, SkillPriority } from '@/types/roadmap'

interface RoadmapItemProps {
  item: RoadmapItemType
  onStatusChange: (itemId: string, status: RoadmapStatus) => void
}

const PRIORITY_STYLES: Record<SkillPriority, { label: string; className: string }> = {
  critical:     { label: 'Critical',     className: 'bg-red-100 text-red-700' },
  important:    { label: 'Important',    className: 'bg-orange-100 text-orange-700' },
  nice_to_have: { label: 'Nice to Have', className: 'bg-gray-100 text-gray-600' },
}

const STATUS_META: Record<RoadmapStatus, { label: string; buttonClass: string }> = {
  not_started: { label: 'Mark In Progress',  buttonClass: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100' },
  in_progress: { label: 'Mark Completed',    buttonClass: 'bg-green-50 text-green-700 hover:bg-green-100' },
  completed:   { label: 'Completed',         buttonClass: 'bg-green-100 text-green-700 cursor-default' },
}

function nextStatus(current: RoadmapStatus): RoadmapStatus {
  if (current === 'not_started') return 'in_progress'
  if (current === 'in_progress') return 'completed'
  return 'completed'
}

export function RoadmapItem({ item, onStatusChange }: RoadmapItemProps) {
  const [expanded, setExpanded]         = useState(false)
  const [updating, setUpdating]         = useState(false)
  const [currentStatus, setCurrentStatus] = useState<RoadmapStatus>(item.status)

  const priority   = PRIORITY_STYLES[item.priority] ?? PRIORITY_STYLES.nice_to_have
  const statusMeta = STATUS_META[currentStatus]
  const isDone     = currentStatus === 'completed'

  async function handleStatusClick() {
    if (updating || isDone) return
    const next = nextStatus(currentStatus)

    setUpdating(true)
    setCurrentStatus(next) // optimistic update

    try {
      const res = await fetch(`/api/roadmap/${item.id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ status: next }),
      })
      if (!res.ok) throw new Error('update failed')
      onStatusChange(item.id, next)
    } catch {
      setCurrentStatus(currentStatus) // revert on failure
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className={cn(
      'bg-white rounded-xl border border-gray-200 shadow-sm transition-all',
      isDone && 'opacity-70 border-green-100'
    )}>
      <div className="p-5">

        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            {/* Status icon */}
            {isDone
              ? <CheckCircle className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
              : currentStatus === 'in_progress'
                ? <Loader2 className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5 animate-spin" />
                : <Circle className="h-5 w-5 text-gray-300 shrink-0 mt-0.5" />
            }

            <div className="min-w-0">
              {/* Skill name */}
              <h3 className={cn(
                'text-sm font-semibold text-gray-900',
                isDone && 'line-through text-gray-500'
              )}>
                {item.skill_name}
              </h3>

              {/* Meta row */}
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', priority.className)}>
                  {priority.label}
                </span>
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <Clock className="h-3 w-3" />
                  ~{item.estimated_hours} hours
                </span>
                <span className="text-xs text-gray-300">#{item.order_index}</span>
              </div>
            </div>
          </div>

          {/* Status toggle button */}
          {!isDone && (
            <button
              onClick={handleStatusClick}
              disabled={updating}
              className={cn(
                'shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                statusMeta.buttonClass,
                updating && 'opacity-50 cursor-wait'
              )}
            >
              {statusMeta.label}
            </button>
          )}
          {isDone && (
            <span className="shrink-0 rounded-lg bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-700">
              Done
            </span>
          )}
        </div>

        {/* Expand toggle */}
        {item.resources && item.resources.length > 0 && (
          <>
            <button
              onClick={() => setExpanded(!expanded)}
              className="mt-3 flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              {expanded
                ? <><ChevronUp className="h-3.5 w-3.5" />Hide resources</>
                : <><ChevronDown className="h-3.5 w-3.5" />Show {item.resources.length} free resources</>
              }
            </button>

            {/* Resources list */}
            {expanded && (
              <div className="mt-3 space-y-2">
                {item.resources.map((resource, idx) => (
                  <a
                    key={idx}
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50 px-3.5 py-2.5 hover:border-indigo-200 hover:bg-indigo-50/50 transition-colors group"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate group-hover:text-indigo-700 transition-colors">
                        {resource.title}
                      </p>
                      <p className="text-xs text-gray-400">{resource.platform}</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-gray-300 group-hover:text-indigo-500 shrink-0 transition-colors" />
                  </a>
                ))}
                <p className="pt-1 text-xs text-gray-400 italic">
                  All resources are free · AI-recommended links
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
