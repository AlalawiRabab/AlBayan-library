'use client'

import React from 'react'
import type { AnalyticsFilters, ImpactDataset, ImprovementLevel } from '@/lib/analytics/types'
import { improvementLevelLabel } from '@/lib/analytics/improvementEngine'

type Props = {
  dataset: ImpactDataset
  filters: AnalyticsFilters
  onChange: (next: AnalyticsFilters) => void
  showTeacherFilter?: boolean
}

const LEVELS: Array<ImprovementLevel | 'all'> = ['all', 'high', 'moderate', 'limited', 'stable', 'decline', 'insufficient']

export default function AnalyticsFiltersBar({ dataset, filters, onChange, showTeacherFilter }: Props) {
  const grades = [...new Set(dataset.students.map((s) => s.grade_level).filter((g): g is number => g !== null))].sort((a, b) => a - b)
  const classrooms = dataset.classrooms.filter((classroom) =>
    filters.gradeLevel === 'all' ? true : classroom.grade === filters.gradeLevel
  )
  const students = dataset.students.filter((student) => {
    if (filters.gradeLevel !== 'all' && student.grade_level !== filters.gradeLevel) return false
    if (filters.classroomId !== 'all' && student.classroom_id !== filters.classroomId) return false
    if (filters.teacherId !== 'all' && student.teacher_id !== filters.teacherId) return false
    return true
  })

  const set = <K extends keyof AnalyticsFilters>(key: K, value: AnalyticsFilters[K]) => {
    onChange({ ...filters, [key]: value })
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <label className="text-sm font-semibold text-slate-600">
          الصف
          <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={String(filters.gradeLevel)} onChange={(e) => set('gradeLevel', e.target.value === 'all' ? 'all' : Number(e.target.value))}>
            <option value="all">الكل</option>
            {grades.map((grade) => <option key={grade} value={grade}>الصف {grade}</option>)}
          </select>
        </label>

        <label className="text-sm font-semibold text-slate-600">
          الفصل
          <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={filters.classroomId} onChange={(e) => set('classroomId', e.target.value)}>
            <option value="all">الكل</option>
            {classrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}
          </select>
        </label>

        {showTeacherFilter ? (
          <label className="text-sm font-semibold text-slate-600">
            المعلمة
            <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={filters.teacherId} onChange={(e) => set('teacherId', e.target.value)}>
              <option value="all">الكل</option>
              {dataset.teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
            </select>
          </label>
        ) : null}

        <label className="text-sm font-semibold text-slate-600">
          الطالبة
          <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={filters.studentId} onChange={(e) => set('studentId', e.target.value)}>
            <option value="all">الكل</option>
            {students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
          </select>
        </label>

        <label className="text-sm font-semibold text-slate-600">
          القصة
          <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={filters.storyId} onChange={(e) => set('storyId', e.target.value)}>
            <option value="all">الكل</option>
            {dataset.stories.map((story) => <option key={story.id} value={story.id}>{story.title}</option>)}
          </select>
        </label>

        <label className="text-sm font-semibold text-slate-600">
          من تاريخ
          <input type="date" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={filters.dateFrom || ''} onChange={(e) => set('dateFrom', e.target.value || null)} />
        </label>

        <label className="text-sm font-semibold text-slate-600">
          إلى تاريخ
          <input type="date" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={filters.dateTo || ''} onChange={(e) => set('dateTo', e.target.value || null)} />
        </label>

        <label className="text-sm font-semibold text-slate-600">
          نوع التقييم
          <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={filters.assessmentType} onChange={(e) => set('assessmentType', e.target.value as AnalyticsFilters['assessmentType'])}>
            <option value="overall">الأداء العام</option>
            <option value="voice">القراءة الصوتية</option>
            <option value="comprehension">الفهم القرائي</option>
            <option value="all">أي تقييم صالح</option>
          </select>
        </label>

        <label className="text-sm font-semibold text-slate-600">
          مستوى التحسن
          <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={filters.improvementLevel} onChange={(e) => set('improvementLevel', e.target.value as AnalyticsFilters['improvementLevel'])}>
            {LEVELS.map((level) => (
              <option key={level} value={level}>{level === 'all' ? 'الكل' : improvementLevelLabel(level)}</option>
            ))}
          </select>
        </label>

        <label className="text-sm font-semibold text-slate-600">
          نمط المقارنة
          <select className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={filters.comparisonMode} onChange={(e) => set('comparisonMode', e.target.value as AnalyticsFilters['comparisonMode'])}>
            <option value="since_start">منذ بداية المشاركة / ضمن الفترة</option>
            <option value="within_range">خلال الفترة المحددة فقط</option>
          </select>
        </label>

        <label className="text-sm font-semibold text-slate-600 md:col-span-2">
          بحث بالاسم
          <input className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" value={filters.search} onChange={(e) => set('search', e.target.value)} placeholder="اسم الطالبة" />
        </label>
      </div>
      <p className="text-xs text-slate-500">
        ملاحظة: درجة القراءة الصوتية الحالية تعتمد على دقة الكلمات (WER) وليست مقياسًا مستقلًا للطلاقة أو التنغيم أو السرعة.
      </p>
    </div>
  )
}
