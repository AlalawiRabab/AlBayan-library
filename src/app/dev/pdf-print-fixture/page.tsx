'use client'

/**
 * Privacy-safe print fixture for PDF quality review.
 * Synthetic data only — no real student identifiers, no audio URLs.
 */
import React, { Suspense, useEffect, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import ImpactReportView from '@/components/analytics/ImpactReportView'
import StudentPortfolioPrintReport from '@/components/analytics/StudentPortfolioPrintReport'
import { analyzeImpact, createEmptyFilters, DEFAULT_IMPROVEMENT_THRESHOLDS } from '@/lib/analytics/improvementEngine'
import { prepareAndPrint } from '@/lib/analytics/printExport'
import type { ImpactDataset, ImpactStudent, ScoredAttempt, StudentImpactProfile } from '@/lib/analytics/types'

function student(id: string, name: string): ImpactStudent {
  return {
    id,
    name,
    is_registered: true,
    classroom_id: 'class-a',
    classroom_name: 'فصل أ',
    grade_level: 4,
    teacher_id: 'teacher-1',
    teacher_name: 'معلمة [محجوب]'
  }
}

function buildAttempts(prefix: string, scores: Array<[number, number]>, dates: string[]): ScoredAttempt[] {
  return scores.map(([voice, comprehension], index) => ({
    submissionId: `${prefix}-${index + 1}`,
    storyId: index < 2 ? 'story-a' : 'story-b',
    storyTitle: index < 2 ? 'قصة تجريبية أ' : 'قصة تجريبية ب',
    at: dates[index],
    voice,
    comprehension,
    overall: Math.round((voice + comprehension) / 2),
    hasAudio: index !== 2
  }))
}

function metric(first: number, last: number) {
  const points = last - first
  return {
    first,
    last,
    points,
    relativePercent: first === 0 ? null : (points / first) * 100,
    computable: true,
    eligible: true
  }
}

function profileFrom(
  id: string,
  name: string,
  scorePairs: Array<[number, number]>,
  dates: string[],
  level: StudentImpactProfile['level']
): StudentImpactProfile {
  const attempts = buildAttempts(id, scorePairs, dates)
  const first = attempts[0]
  const last = attempts[attempts.length - 1]
  return {
    student: student(id, name),
    attempts,
    recordingCount: attempts.filter((item) => item.hasAudio).length,
    gradedCount: attempts.length,
    firstAt: first.at,
    lastAt: last.at,
    spanDays: 74,
    voice: metric(first.voice ?? 0, last.voice ?? 0),
    comprehension: metric(first.comprehension ?? 0, last.comprehension ?? 0),
    overall: metric(first.overall ?? 0, last.overall ?? 0),
    primaryPoints: (last.overall ?? 0) - (first.overall ?? 0),
    primaryRelative: first.overall ? (((last.overall ?? 0) - (first.overall ?? 0)) / first.overall) * 100 : null,
    level,
    currentOverall: last.overall,
    mastery: (last.overall ?? 0) >= DEFAULT_IMPROVEMENT_THRESHOLDS.masteryMin,
    needsSupport: (last.overall ?? 0) <= DEFAULT_IMPROVEMENT_THRESHOLDS.supportMax,
    sameStoryComparable: false,
    sameStoryId: null,
    firstSubmissionId: first.submissionId,
    lastSubmissionId: last.submissionId,
    firstHasAudio: first.hasAudio,
    lastHasAudio: last.hasAudio
  }
}

const DATES = [
  '2026-01-05T10:00:00.000Z',
  '2026-01-20T10:00:00.000Z',
  '2026-02-10T10:00:00.000Z',
  '2026-02-25T10:00:00.000Z',
  '2026-03-10T10:00:00.000Z',
  '2026-03-20T10:00:00.000Z'
]

function buildFixture() {
  const peers = [
    profileFrom('student-redacted', 'طالبة [محجوب]', [[50, 60], [62, 66], [70, 74], [78, 80], [84, 86], [90, 86]], DATES, 'high'),
    profileFrom('peer-1', 'طالبة [محجوب-2]', [[55, 60], [60, 64], [65, 66], [70, 68], [72, 70], [72, 68]], DATES, 'moderate'),
    profileFrom('peer-2', 'طالبة [محجوب-3]', [[54, 60], [56, 60], [58, 61], [58, 62], [60, 62], [60, 62]], DATES, 'limited')
  ]

  const dataset: ImpactDataset = {
    generated_at: new Date().toISOString(),
    scope: 'teacher',
    students: peers.map((item) => item.student),
    stories: [
      { id: 'story-a', title: 'قصة تجريبية أ', grade_level: 4 },
      { id: 'story-b', title: 'قصة تجريبية ب', grade_level: 4 }
    ],
    classrooms: [{ id: 'class-a', name: 'فصل أ', grade: 4, teacher_id: 'teacher-1', teacher_name: 'معلمة [محجوب]' }],
    teachers: [{ id: 'teacher-1', name: 'معلمة [محجوب]', assigned_grade: 4 }],
    submissions: peers.flatMap((profile) =>
      profile.attempts.map((attempt) => ({
        id: `${profile.student.id}-${attempt.submissionId}`,
        student_id: profile.student.id,
        story_id: attempt.storyId,
        story_title: attempt.storyTitle,
        form_id: null,
        grade: attempt.comprehension,
        voice_grade: attempt.voice,
        submitted_at: attempt.at,
        graded_at: attempt.at,
        status: 'graded',
        has_audio: attempt.hasAudio
      }))
    )
  }

  const filters = createEmptyFilters()
  filters.gradeLevel = 4
  filters.assessmentType = 'overall'
  const analysis = analyzeImpact(dataset, filters, DEFAULT_IMPROVEMENT_THRESHOLDS)
  return { dataset, filters, analysis, profile: peers[0], peers }
}

function FixtureBody() {
  const searchParams = useSearchParams()
  const mode = searchParams.get('mode') || 'both'
  const fixture = useMemo(() => buildFixture(), [])

  useEffect(() => {
    document.documentElement.setAttribute('data-pdf-fixture', '1')
  }, [])

  const offscreen = searchParams.get('offscreen') === '1'

  return (
    <div className="bg-white p-4 text-ink" dir="rtl" id="pdf-print-fixture">
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <button type="button" className="rounded-xl border px-4 py-2 text-sm font-bold" onClick={() => prepareAndPrint()}>
          طباعة / حفظ PDF
        </button>
        <a className="rounded-xl border px-4 py-2 text-sm font-bold" href="?mode=individual">فردي</a>
        <a className="rounded-xl border px-4 py-2 text-sm font-bold" href="?mode=group">جماعي</a>
        <a className="rounded-xl border px-4 py-2 text-sm font-bold" href="?mode=both">كلاهما</a>
        <a className="rounded-xl border px-4 py-2 text-sm font-bold" href="?mode=group&offscreen=1">جماعي offscreen</a>
      </div>

      <div id="analytics-print-root" className={offscreen ? 'print-only-root print-only' : undefined}>
        {(mode === 'individual' || mode === 'both') ? (
          <StudentPortfolioPrintReport
            profile={fixture.profile}
            peers={fixture.peers}
            thresholds={DEFAULT_IMPROVEMENT_THRESHOLDS}
            redactName
          />
        ) : null}

        {(mode === 'group' || mode === 'both') ? (
          <div className={mode === 'both' ? 'mt-10 break-before-page' : undefined}>
            <ImpactReportView
              analysis={fixture.analysis}
              filters={fixture.filters}
              dataset={fixture.dataset}
              forPrint
              scopeLabel="نطاق تجريبي للمراجعة (بيانات محجوبة)"
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default function PdfPrintFixturePage() {
  if (process.env.NODE_ENV === 'production') {
    return (
      <div className="p-8 text-center text-slate-600" dir="rtl">
        صفحة مراجعة داخلية غير متاحة في الإنتاج.
      </div>
    )
  }

  return (
    <Suspense fallback={<div className="p-8 text-center" dir="rtl">جاري التجهيز...</div>}>
      <FixtureBody />
    </Suspense>
  )
}
