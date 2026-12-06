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
import type { ImpactAnalysisResult, AnalyticsFilters } from '@/lib/analytics/types'

type Props = {
  analysis: ImpactAnalysisResult
  filters: AnalyticsFilters
  scopeLabel: string
}

export default function ImpactReportView({ analysis, filters, scopeLabel }: Props) {
  const avg = analysis.kpis.averages
  const strengths: string[] = []
  const opportunities: string[] = []

  if ((avg.avgPoints ?? 0) > 0) strengths.push('متوسط مقدار التحسن لدى الطالبات المؤهلات موجب استنادًا إلى الفرق بين أول وآخر تقييم صالح.')
  if ((avg.improvedShare ?? 0) >= 50) strengths.push('أكثر من نصف الطالبات المؤهلات للمقارنة أظهرن تحسنًا في المؤشر الأساسي المحدد.')
  if (analysis.kpis.masteryCount > 0) strengths.push(`بلغ عدد الطالبات في مستوى الإتقان الحالي ${analysis.kpis.masteryCount}.`)

  if (analysis.kpis.needsSupportCount > 0) opportunities.push(`هناك ${analysis.kpis.needsSupportCount} طالبة بحاجة إلى دعم إضافي وفق العتبة الحالية أو بسبب التراجع.`)
  if (analysis.levelDistribution.find((item) => item.level === 'insufficient')?.count) {
    opportunities.push('عدد من الطالبات لديهن تقييم واحد فقط؛ زيادة تكرار التسجيلات المقيّمة يحسّن قابلية قياس الأثر.')
  }
  if ((avg.avgPoints ?? 0) <= 0) opportunities.push('متوسط مقدار التحسن غير موجب في الفترة الحالية ضمن الطالبات المؤهلات.')

  return (
    <div className="space-y-6 print-report bg-white text-ink" id="albayan-impact-report">
      <header className="border-b border-slate-200 pb-4">
        <img src="/logow.png" alt="البيان" className="h-16 w-auto mb-3" />
        <h1 className="text-2xl md:text-3xl font-black">تقرير قياس أثر مكتبة البيان في تحسين نواتج التعلم والمهارات القرائية</h1>
        <p className="text-sm text-slate-600 mt-2">{scopeLabel}</p>
        <p className="text-sm text-slate-600">
          الفترة: {filters.dateFrom || 'بداية البيانات المتاحة'} → {filters.dateTo || 'آخر تقييم متاح'}
        </p>
        <p className="text-xs text-slate-500 mt-2">
          يستند التقرير إلى الدرجات المخزّنة فعليًا فقط، دون إعادة تحليل التسجيلات الصوتية ودون نسب تقديرية.
          لا يدّعي التقرير أن التحسن ناتج حصري عن المكتبة دون أدلة سببية إضافية.
        </p>
      </header>

      <section>
        <h2 className="text-xl font-bold mb-3">أعداد المستفيدات والمؤشرات الكمية</h2>
        <KpiGrid kpis={analysis.kpis} />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
        <div className="rounded-xl border p-3"><p className="text-slate-500">القراءة الصوتية</p><p className="font-bold">{formatScore(avg.firstVoice)} → {formatScore(avg.lastVoice)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-slate-500">الفهم القرائي</p><p className="font-bold">{formatScore(avg.firstComprehension)} → {formatScore(avg.lastComprehension)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-slate-500">الأداء العام</p><p className="font-bold">{formatScore(avg.firstOverall)} → {formatScore(avg.lastOverall)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-slate-500">متوسط مقدار التحسن</p><p className="font-bold">{formatPoints(avg.avgPoints)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-slate-500">متوسط التحسن النسبي</p><p className="font-bold">{formatPercent(avg.avgRelative)}</p></div>
        <div className="rounded-xl border p-3"><p className="text-slate-500">عدد المؤهلات للمقارنة</p><p className="font-bold">{avg.eligibleCount}</p></div>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-3">مستويات التحسن</h2>
        <ul className="space-y-1 text-sm">
          {analysis.levelDistribution.map((item) => (
            <li key={item.level}>{improvementLevelLabel(item.level)}: {item.count}</li>
          ))}
        </ul>
      </section>

      <section className="print-charts">
        <h2 className="text-xl font-bold mb-3">الرسوم البيانية</h2>
        <ImpactCharts analysis={analysis} />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <h3 className="font-bold mb-2">نقاط القوة المستندة إلى النتائج</h3>
          {strengths.length === 0 ? <p className="text-sm text-slate-600">لا توجد بيانات كافية لاستخلاص نقاط قوة كمية.</p> : (
            <ul className="list-disc pr-5 text-sm space-y-1">{strengths.map((item) => <li key={item}>{item}</li>)}</ul>
          )}
        </div>
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
          <h3 className="font-bold mb-2">فرص التحسين المستندة إلى النتائج</h3>
          {opportunities.length === 0 ? <p className="text-sm text-slate-600">لا توجد بيانات كافية لاستخلاص فرص تحسين كمية.</p> : (
            <ul className="list-disc pr-5 text-sm space-y-1">{opportunities.map((item) => <li key={item}>{item}</li>)}</ul>
          )}
        </div>
      </section>
    </div>
  )
}
