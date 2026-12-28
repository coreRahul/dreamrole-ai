'use client'

import { useState, useRef, useCallback } from 'react'
import { Upload, FileText, X, CheckCircle } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { validateResumeFile } from '@/lib/utils/resume-parser'

interface ResumeUploadProps {
  onUploadComplete: (resumeId: string, fileName: string) => void
}

type UploadState = 'idle' | 'dragging' | 'uploading' | 'success' | 'error'

export function ResumeUpload({ onUploadComplete }: ResumeUploadProps) {
  const [state, setState]       = useState<UploadState>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [fileName, setFileName] = useState('')
  const [progress, setProgress] = useState(0)
  const inputRef                = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(async (file: File) => {
    // Client-side validation first — no request made if invalid
    const validation = validateResumeFile(file)
    if (!validation.valid) {
      setErrorMsg(validation.error)
      setState('error')
      return
    }

    setState('uploading')
    setFileName(file.name)
    setErrorMsg('')
    setProgress(30)

    const formData = new FormData()
    formData.append('file', file)

    try {
      setProgress(60)
      const res = await fetch('/api/resume/upload', {
        method: 'POST',
        body:   formData,
      })

      setProgress(90)
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error ?? 'Upload failed')
      }

      setProgress(100)
      setState('success')
      onUploadComplete(data.resumeId, data.fileName)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed. Please try again.'
      setErrorMsg(msg)
      setState('error')
      setProgress(0)
    }
  }, [onUploadComplete])

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setState('idle')
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    // Reset input so the same file can be re-uploaded
    e.target.value = ''
  }

  function reset() {
    setState('idle')
    setErrorMsg('')
    setFileName('')
    setProgress(0)
  }

  if (state === 'success') {
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-8 text-center">
        <CheckCircle className="mx-auto h-10 w-10 text-green-500 mb-3" />
        <p className="text-sm font-semibold text-green-800">Resume uploaded successfully</p>
        <p className="mt-1 text-xs text-green-600 truncate max-w-xs mx-auto">{fileName}</p>
        <button
          onClick={reset}
          className="mt-4 text-xs font-medium text-green-700 hover:text-green-900 underline"
        >
          Upload a different resume
        </button>
      </div>
    )
  }

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setState('dragging') }}
        onDragLeave={() => setState(s => s === 'dragging' ? 'idle' : s)}
        onDrop={onDrop}
        onClick={() => state !== 'uploading' && inputRef.current?.click()}
        className={cn(
          'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-all cursor-pointer',
          state === 'dragging'  && 'border-indigo-400 bg-indigo-50',
          state === 'uploading' && 'border-indigo-300 bg-indigo-50/50 cursor-wait',
          state === 'error'     && 'border-red-300 bg-red-50',
          state === 'idle'      && 'border-gray-300 bg-gray-50 hover:border-indigo-400 hover:bg-indigo-50/40',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={onInputChange}
          className="sr-only"
        />

        {state === 'uploading' ? (
          <>
            <div className="mb-3 h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
            <p className="text-sm font-medium text-indigo-700">Uploading…</p>
            <div className="mt-3 w-48 rounded-full bg-indigo-100 h-1.5">
              <div
                className="h-1.5 rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </>
        ) : state === 'error' ? (
          <>
            <X className="mx-auto h-10 w-10 text-red-400 mb-3" />
            <p className="text-sm font-semibold text-red-700">{errorMsg}</p>
            <p className="mt-1 text-xs text-red-500">Click to try again</p>
          </>
        ) : (
          <>
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100">
              {state === 'dragging'
                ? <FileText className="h-7 w-7 text-indigo-600" />
                : <Upload className="h-7 w-7 text-indigo-500" />
              }
            </div>
            <p className="text-sm font-semibold text-gray-900">
              {state === 'dragging' ? 'Drop your resume here' : 'Drop your resume here'}
            </p>
            <p className="mt-1 text-xs text-gray-500">or click to browse files</p>
            <p className="mt-3 text-xs text-gray-400">PDF or DOCX · max 5 MB</p>
          </>
        )}
      </div>
    </div>
  )
}
