'use client'

import React from 'react'
import ImpactCharts from '@/components/analytics/ImpactCharts'
import KpiGrid from '@/components/analytics/KpiGrid'
import {
  formatPercent,
  formatPoints,
  formatScore,
  improvementLevelLabel
} from '@/lib/analytics/improvementEngine'
import type { ImpactAnalysisResult, AnalyticsFilters, ImpactDataset } from '@/lib/analytics/types'

type Props = {
  analysis: ImpactAnalysisResult
  filters: AnalyticsFilters
  scopeLabel: string
  dataset?: ImpactDataset | null
  forPrint?: boolean
}

function assessmentTypeLabel(value: AnalyticsFilters['assessmentType']): string {
  if (value === 'all') return 'الكل'
  if (value === 'voice') return 'القراءة الصوتية'
  if (value === 'comprehension') return 'الفهم القرائي'
  return 'الأداء العام'
}

function filterSummary(filters: AnalyticsFilters, dataset?: ImpactDataset | null): string[] {
  const classroomName = filters.classroomId === 'all'
    ? 'الكل'
    : dataset?.classrooms.find((item) => item.id === filters.classroomId)?.name || filters.classroomId
  const storyTitle = filters.storyId === 'all'
    ? 'الكل'
    : dataset?.stories.find((item) => item.id === filters.storyId)?.title || filters.storyId
  const teacherName = filters.teacherId === 'all'
    ? 'الكل'
    : dataset?.teachers?.find((item) => item.id === filters.teacherId)?.name || filters.teacherId

  const rows: string[] = []
  rows.push(`الصف: ${filters.gradeLevel === 'all' ? 'الكل' : filters.gradeLevel}`)
  rows.push(`الفصل: ${classroomName}`)
  rows.push(`المعلمة: ${teacherName}`)
  rows.push(`القصة: ${storyTitle}`)
  rows.push(`نوع التقييم: ${assessmentTypeLabel(filters.assessmentType)}`)
  rows.push(`مستوى التحسن: ${filters.improvementLevel === 'all' ? 'الكل' : improvementLevelLabel(filters.improvementLevel)}`)
  rows.push(`نمط المقارنة: ${filters.comparisonMode === 'within_range' ? 'خلال الفترة' : 'منذ بداية المشاركة / ضمن الفترة'}`)
  return rows
}

export default function ImpactReportView({ analysis, filters, scopeLabel, dataset = null, forPrint = false }: Props) {
  const avg = analysis.kpis.averages
  const strengths: string[] = []
  const opportunities: string[] = []
  const issuedAt = new Date().toLocaleString('ar-SA')
  const periodLabel = `${filters.dateFrom || 'بداية البيانات المتاحة'} → ${filters.dateTo || 'آخر تقييم متاح'}`

  if ((avg.avgPoints ?? 0) > 0) strengths.push('متوسط مقدار التحسن لدى الطالبات المؤهلات موجب استنادًا إلى الفرق بين أول وآخر تقييم صالح.')
  if ((avg.improvedShare ?? 0) >= 50) strengths.push('أكثر من نصف الطالبات المؤهلات للمقارنة أظهرن تحسنًا في المؤشر الأساسي المحدد.')
  if (analysis.kpis.masteryCount > 0) strengths.push(`بلغ عدد الطالبات في مستوى الإتقان الحالي ${analysis.kpis.masteryCount}.`)

  if (analysis.kpis.needsSupportCount > 0) opportunities.push(`هناك ${analysis.kpis.needsSupportCount} طالبة بحاجة إلى دعم إضافي وفق العتبة الحالية أو بسبب التراجع.`)
  if (analysis.levelDistribution.find((item) => item.level === 'insufficient')?.count) {
    opportunities.push('عدد من الطالبات لديهن تقييم واحد فقط؛ زيادة تكرار التسجيلات المقيّمة يحسّن قابلية قياس الأثر.')
  }
  if ((avg.avgPoints ?? 0) <= 0) opportunities.push('متوسط مقدار التحسن غير موجب في الفترة الحالية ضمن الطالبات المؤهلات.')

  return (
    <div className="space-y-6 print-report print-a4 bg-white text-ink" id="albayan-impact-report" dir="rtl">
      <header className="print-avoid-break border-b border-slate-300 pb-4">
        <div className="mb-3 flex items-center gap-4">
          <img src="/logow.png" alt="شعار مكتبة البيان" className="h-16 w-auto object-contain" />
          <div>
            <p className="text-xs font-bold text-slate-500">مكتبة البيان / الهوية المعتمدة للمنصة</p>
            <h1 className="text-2xl font-black leading-snug md:text-3xl">
              تقرير قياس أثر مكتبة البيان في تحسين نواتج التعلم والمهارات القرائية
            </h1>
          </div>
        </div>
        <p className="text-sm text-slate-600">{scopeLabel}</p>
        <p className="text-sm text-slate-600">الفترة الزمنية: <b>{periodLabel}</b></p>
        <p className="text-sm text-slate-600">تاريخ إصدار التقرير: <b>{issuedAt}</b></p>
        <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-600">
          {filterSummary(filters, dataset).map((item) => (
            <span key={item} className="rounded-full border border-slate-200 px-2 py-1">{item}</span>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          يستند التقرير إلى الدرجات المخزّنة فعليًا فقط، وفق الفلاتر المحددة والبيانات المعروضة، دون إعادة تحليل التسجيلات الصوتية ودون نسب تقديرية.
        </p>
      </header>

      <section className="print-avoid-break">
        <h2 className="mb-3 text-xl font-bold">أعداد المستفيدات والمؤشرات الكمية</h2>
        <KpiGrid kpis={analysis.kpis} />
      </section>

      <section className="print-avoid-break grid grid-cols-1 gap-3 text-sm md:grid-cols-3">
        <div className="rounded-xl border p-3"><p className="text-slate-500">القراءة الصوتية</p><p className="font-bold print-metric-number">{formatScore(avg.firstVoice)} → {formatScore(avg.lastVoice)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-slate-500">الفهم القرائي</p><p className="font-bold print-metric-number">{formatScore(avg.firstComprehension)} → {formatScore(avg.lastComprehension)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-slate-500">الأداء العام</p><p className="font-bold print-metric-number">{formatScore(avg.firstOverall)} → {formatScore(avg.lastOverall)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-slate-500">متوسط مقدار التحسن</p><p className="font-bold print-metric-number">{formatPoints(avg.avgPoints)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-slate-500">متوسط التحسن النسبي</p><p className="font-bold print-metric-number">{formatPercent(avg.avgRelative)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-slate-500">عدد المؤهلات للمقارنة</p><p className="font-bold print-metric-number">{avg.eligibleCount}</p></div>
      </section>

      <section className="print-avoid-break">
        <h2 className="mb-3 text-xl font-bold">مستويات التحسن</h2>
        <ul className="space-y-1 text-sm">
          {analysis.levelDistribution.map((item) => (
            <li key={item.level}>{improvementLevelLabel(item.level)}: <span className="print-metric-number">{item.count}</span></li>
          ))}
        </ul>
        {forPrint ? (
          <p className="mt-3 text-xs text-slate-500">
            مجموع تصنيفات التحسن = {analysis.filteredProfiles.length} طالبة ضمن نطاق الفلتر الحالي
            (مسجلات: {analysis.kpis.registeredStudents}، غير مسجلات ضمن النطاق: {Math.max(0, analysis.filteredProfiles.length - analysis.kpis.registeredStudents)}).
            مؤشر «الطالبات المسجلات» يعد المسجلات فقط، بينما توزيع المستويات يشمل كل الطالبات داخل الفلتر بمعرّف فريد لكل طالبة.
            نسبة الإتقان = المتقنات ÷ جميع الطالبات ضمن نطاق الفلتر. متوسطات الأول/الأخير ومقدار التحسن تُحسب على المؤهلات للمقارنة فقط ({avg.eligibleCount}).
          </p>
        ) : null}
      </section>

      <section className="print-charts">
        <h2 className="mb-3 text-xl font-bold">الرسوم البيانية وفق البيانات المعروضة</h2>
        <ImpactCharts analysis={analysis} forPrint={forPrint} />
      </section>

      <section className="print-avoid-break grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <h3 className="mb-2 font-bold">نقاط القوة المستندة إلى النتائج</h3>
          {strengths.length === 0 ? <p className="text-sm text-slate-600">لا توجد بيانات كافية لاستخلاص نقاط قوة كمية.</p> : (
            <ul className="list-disc space-y-1 pr-5 text-sm">{strengths.map((item) => <li key={item}>{item}</li>)}</ul>
          )}
        </div>
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
          <h3 className="mb-2 font-bold">فرص التحسين المستندة إلى النتائج</h3>
          {opportunities.length === 0 ? <p className="text-sm text-slate-600">لا توجد بيانات كافية لاستخلاص فرص تحسين كمية.</p> : (
            <ul className="list-disc space-y-1 pr-5 text-sm">{opportunities.map((item) => <li key={item}>{item}</li>)}</ul>
          )}
        </div>
      </section>

      <footer className="border-t border-slate-300 pt-3 text-xs text-slate-500">
        تقرير جماعي مطبوع محليًا من مكتبة البيان — بدون خدمات PDF خارجية وبدون إعادة تحليل صوتي.
      </footer>
    </div>
  )
}
