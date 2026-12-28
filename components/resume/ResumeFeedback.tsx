import { Sparkles, Briefcase, GraduationCap } from 'lucide-react'
import { JobSkillTags } from '@/components/job/JobSkillTags'
import type { ResumeAnalysis, ExtractedExperience, ExtractedEducation } from '@/types/resume'

interface ResumeFeedbackProps {
  analysis: ResumeAnalysis
}

function ExperienceItem({ item }: { item: ExtractedExperience }) {
  return (
    <div className="border-l-2 border-indigo-200 pl-4 py-1">
      <p className="text-sm font-semibold text-gray-900">{item.title}</p>
      <p className="text-xs text-gray-500">{item.company} · {item.duration}</p>
      {item.description && (
        <p className="mt-1 text-xs text-gray-600 leading-relaxed">{item.description}</p>
      )}
    </div>
  )
}

function EducationItem({ item }: { item: ExtractedEducation }) {
  return (
    <div className="border-l-2 border-purple-200 pl-4 py-1">
      <p className="text-sm font-semibold text-gray-900">{item.degree}</p>
      <p className="text-xs text-gray-500">
        {item.institution}
        {item.year && ` · ${item.year}`}
        {item.field && ` · ${item.field}`}
      </p>
    </div>
  )
}

export function ResumeFeedback({ analysis }: ResumeFeedbackProps) {
  const hasExperience = analysis.extracted_experience?.length > 0
  const hasEducation  = analysis.extracted_education?.length > 0
  const hasSkills     = analysis.extracted_skills?.length > 0

  return (
    <div className="space-y-5">

      {/* AI Feedback */}
      {analysis.feedback_text && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100">
              <Sparkles className="h-4 w-4 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">AI Feedback</h2>
              <p className="text-xs text-gray-400">AI-analyzed · not sourced fact</p>
            </div>
          </div>
          <div className="space-y-3">
            {analysis.feedback_text.split('\n\n').filter(Boolean).map((para, i) => (
              <p key={i} className="text-sm text-gray-700 leading-relaxed">{para}</p>
            ))}
          </div>
        </div>
      )}

      {/* Extracted Skills */}
      {hasSkills && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Skills Found in Your Resume</h2>
          <JobSkillTags skills={analysis.extracted_skills} max={20} />
        </div>
      )}

      {/* Experience */}
      {hasExperience && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Briefcase className="h-4 w-4 text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900">Work Experience</h2>
          </div>
          <div className="space-y-4">
            {analysis.extracted_experience.map((item, i) => (
              <ExperienceItem key={i} item={item} />
            ))}
          </div>
        </div>
      )}

      {/* Education */}
      {hasEducation && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="h-4 w-4 text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900">Education</h2>
          </div>
          <div className="space-y-4">
            {analysis.extracted_education.map((item, i) => (
              <EducationItem key={i} item={item} />
            ))}
          </div>
        </div>
      )}

    </div>
  )
}
