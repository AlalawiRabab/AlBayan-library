'use client'

import React, { useMemo } from 'react'
import { ANALYTICS_COLORS } from '@/components/analytics/chartTheme'
import {
  formatPercent,
  formatPoints,
  formatScore,
  improvementLevelLabel
} from '@/lib/analytics/improvementEngine'
import { buildStudentPortfolioMetrics } from '@/lib/analytics/portfolio'
import type { ImprovementThresholds, StudentImpactProfile } from '@/lib/analytics/types'
import { DEFAULT_IMPROVEMENT_THRESHOLDS } from '@/lib/analytics/types'
import PrintChartSurface, { PRINT_CHART_HEIGHT, PRINT_CHART_WIDTH } from '@/components/analytics/PrintChartSurface'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  XAxis,
  YAxis
} from 'recharts'

type Props = {
  profile: StudentImpactProfile
  peers: StudentImpactProfile[]
  thresholds?: ImprovementThresholds
  /** When true, replace student name with a privacy-safe label for sample exports. */
  redactName?: boolean
}

function PrintChartBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="print-avoid-break mb-5 rounded-xl border border-slate-200 p-3">
      <h3 className="mb-2 text-base font-bold text-ink">{title}</h3>
      {children}
    </section>
  )
}

export default function StudentPortfolioPrintReport({
  profile,
  peers,
  thresholds = DEFAULT_IMPROVEMENT_THRESHOLDS,
  redactName = false
}: Props) {
  const metrics = useMemo(
    () => buildStudentPortfolioMetrics(profile, peers, thresholds),
    [profile, peers, thresholds]
  )

  const displayName = redactName ? 'طالبة [محجوب]' : profile.student.name
  const issuedAt = new Date().toLocaleString('ar-SA')
  const periodLabel = `${profile.firstAt ? new Date(profile.firstAt).toLocaleDateString('ar-SA') : '—'} → ${profile.lastAt ? new Date(profile.lastAt).toLocaleDateString('ar-SA') : '—'}`

  const journeyData = profile.attempts.map((attempt, index) => ({
    label: `ت${index + 1}`,
    voice: attempt.voice,
    comprehension: attempt.comprehension,
    overall: attempt.overall
  }))

  const beforeAfter = [
    { metric: 'القراءة', before: profile.voice.first, after: profile.voice.last, delta: profile.voice.points },
    { metric: 'الفهم', before: profile.comprehension.first, after: profile.comprehension.last, delta: profile.comprehension.points },
    { metric: 'العام', before: profile.overall.first, after: profile.overall.last, delta: profile.overall.points }
  ]

  const comparisonData = [
    { name: 'الطالبة', value: profile.currentOverall },
    { name: 'متوسط الفصل', value: metrics.classroomAverageOverall },
    { name: 'المستهدف', value: thresholds.masteryMin }
  ]

  const masteryData = [{
    name: 'الإتقان',
    value: profile.currentOverall === null ? 0 : Math.min(100, Math.max(0, profile.currentOverall)),
    fill: ANALYTICS_COLORS.improvement
  }]

  return (
    <div className="print-report print-a4 text-ink" dir="rtl" id="student-portfolio-print-report">
      <header className="print-avoid-break mb-5 border-b border-slate-300 pb-4">
        <div className="mb-3 flex items-center gap-4">
          <img src="/logow.png" alt="شعار مكتبة البيان" className="h-16 w-auto object-contain" />
          <div>
            <p className="text-xs font-bold text-slate-500">مكتبة البيان / الهوية المعتمدة للمنصة</p>
            <h1 className="text-2xl font-black leading-snug">
              تقرير قياس أثر مكتبة البيان في تحسين الأداء القرائي للطالبة
            </h1>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <p>اسم الطالبة: <b>{displayName}</b></p>
          <p>الصف / الفصل: <b>{profile.student.grade_level ?? '—'} / {profile.student.classroom_name || '—'}</b></p>
          <p>الفترة الزمنية: <b>{periodLabel}</b></p>
          <p>تاريخ إصدار التقرير: <b>{issuedAt}</b></p>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          يعتمد التقرير على الدرجات المخزّنة فعليًا فقط. معلومات التسجيلات الصوتية تُعرض دون كشف الروابط الخاصة.
        </p>
      </header>

      <section className="print-avoid-break mb-5">
        <h2 className="mb-3 text-lg font-bold">المؤشرات الفردية الرئيسية</h2>
        <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-3">
          <div className="rounded-lg border p-2">القصص المقيّمة: <b>{metrics.storiesRead}</b></div>
          <div className="rounded-lg border p-2">التسجيلات الصوتية: <b>{profile.recordingCount}</b></div>
          <div className="rounded-lg border p-2">التقييمات المكتملة: <b>{profile.gradedCount}</b></div>
          <div className="rounded-lg border p-2">أول تقييم: <b>{profile.firstAt ? new Date(profile.firstAt).toLocaleDateString('ar-SA') : '—'}</b></div>
          <div className="rounded-lg border p-2">آخر تقييم: <b>{profile.lastAt ? new Date(profile.lastAt).toLocaleDateString('ar-SA') : '—'}</b></div>
          <div className="rounded-lg border p-2">الأول → الأخير: <b>{formatScore(profile.overall.first)} → {formatScore(profile.overall.last)}</b></div>
          <div className="rounded-lg border p-2">أعلى تقييم: <b>{formatScore(metrics.highestOverall)}</b></div>
          <div className="rounded-lg border p-2">متوسط التقييمات: <b>{formatScore(metrics.averageOverall)}</b></div>
          <div className="rounded-lg border p-2">مقدار التحسن: <b>{formatPoints(profile.overall.points)}</b></div>
          <div className="rounded-lg border p-2">التحسن النسبي: <b>{formatPercent(profile.overall.relativePercent)}</b></div>
          <div className="rounded-lg border p-2">مستوى التحسن: <b>{improvementLevelLabel(profile.level)}</b></div>
          <div className="rounded-lg border p-2">الإتقان / الفجوة: <b>{profile.mastery ? 'متقن' : formatScore(profile.currentOverall)} / {formatScore(metrics.masteryGap)}</b></div>
        </div>
      </section>

      <PrintChartBox title="منحنى رحلة التطور القرائي">
        {journeyData.length === 0 ? <p className="py-16 text-center text-slate-500">لا توجد بيانات كافية</p> : (
          <PrintChartSurface>
            <LineChart width={PRINT_CHART_WIDTH} height={PRINT_CHART_HEIGHT} data={journeyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis domain={[0, 100]} />
              <Legend />
              <Line type="monotone" dataKey="voice" name="دقة القراءة" stroke={ANALYTICS_COLORS.voice} strokeWidth={3} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="comprehension" name="الفهم القرائي" stroke={ANALYTICS_COLORS.comprehension} strokeWidth={3} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="overall" name="الأداء العام" stroke={ANALYTICS_COLORS.overall} strokeWidth={3} dot={false} isAnimationActive={false} />
            </LineChart>
          </PrintChartSurface>
        )}
      </PrintChartBox>

      <PrintChartBox title="المقارنة قبل وبعد">
        <PrintChartSurface>
          <BarChart width={PRINT_CHART_WIDTH} height={PRINT_CHART_HEIGHT} data={beforeAfter}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="metric" />
            <YAxis domain={[0, 100]} />
            <Legend />
            <Bar dataKey="before" name="قبل" fill={ANALYTICS_COLORS.muted} isAnimationActive={false} />
            <Bar dataKey="after" name="بعد" fill={ANALYTICS_COLORS.improvement} isAnimationActive={false} />
          </BarChart>
        </PrintChartSurface>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
          {beforeAfter.map((row) => (
            <div key={row.metric} className="rounded border p-1">تحسن {row.metric}: <b className="print-metric-number">{formatPoints(row.delta)}</b></div>
          ))}
        </div>
      </PrintChartBox>

      <PrintChartBox title="مقارنة الطالبة بمتوسط الفصل والمستهدف">
        <PrintChartSurface>
          <BarChart width={PRINT_CHART_WIDTH} height={PRINT_CHART_HEIGHT} data={comparisonData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis domain={[0, 100]} />
            <Bar dataKey="value" name="المستوى" isAnimationActive={false}>
              {comparisonData.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={entry.name === 'الطالبة' ? ANALYTICS_COLORS.voice : entry.name === 'المستهدف' ? ANALYTICS_COLORS.improvement : ANALYTICS_COLORS.comprehension}
                />
              ))}
            </Bar>
          </BarChart>
        </PrintChartSurface>
        <p className="mt-1 text-xs text-slate-500">متوسط مجهّل لـ {metrics.classroomPeerCount} مشاركة مكافئة دون إظهار أسماء الطالبات الأخريات.</p>
      </PrintChartBox>

      <PrintChartBox title="تطور المشاركة">
        {metrics.participationByMonth.length === 0 ? <p className="py-16 text-center text-slate-500">لا توجد بيانات كافية</p> : (
          <PrintChartSurface>
            <BarChart width={PRINT_CHART_WIDTH} height={PRINT_CHART_HEIGHT} data={metrics.participationByMonth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" hide />
              <YAxis allowDecimals={false} />
              <Legend />
              <Bar dataKey="attempts" name="المشاركات" fill={ANALYTICS_COLORS.voice} isAnimationActive={false} />
              <Bar dataKey="stories" name="القصص" fill={ANALYTICS_COLORS.comprehension} isAnimationActive={false} />
            </BarChart>
          </PrintChartSurface>
        )}
      </PrintChartBox>

      <section className="print-avoid-break mb-5 rounded-xl border border-slate-200 p-3">
        <h3 className="mb-2 text-base font-bold text-ink">مؤشر الإتقان</h3>
        <div className="grid grid-cols-2 items-center gap-3">
          <PrintChartSurface width={320} height={220}>
            <RadialBarChart width={320} height={220} innerRadius="55%" outerRadius="95%" data={masteryData} startAngle={90} endAngle={-270}>
              <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
              <RadialBar background dataKey="value" cornerRadius={8} isAnimationActive={false} />
            </RadialBarChart>
          </PrintChartSurface>
          <div className="text-sm space-y-1">
            <p>المستوى الحالي: <b className="print-metric-number">{formatScore(profile.currentOverall)}</b></p>
            <p>المستهدف: <b className="print-metric-number">{thresholds.masteryMin}</b></p>
            <p>الفجوة المتبقية: <b className="print-metric-number">{formatScore(metrics.masteryGap)}</b></p>
          </div>
        </div>
      </section>

      <section className="print-avoid-break mb-5">
        <h2 className="mb-3 text-lg font-bold">الشواهد الصوتية (معلومات فقط)</h2>
        <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-3">
          {metrics.evidence.map((item) => (
            <div key={item.kind} className="rounded-lg border p-2">
              <p className="font-bold">{item.label}</p>
              {item.attempt ? (
                <>
                  <p>القصة: {item.attempt.storyTitle || '—'}</p>
                  <p>التاريخ: {new Date(item.attempt.at).toLocaleDateString('ar-SA')}</p>
                  <p>درجة القراءة: {formatScore(item.attempt.voice)}</p>
                  <p>وجود تسجيل: {item.attempt.hasAudio ? 'متوفر (يُشغَّل عند الطلب فقط)' : 'غير متوفر'}</p>
                </>
              ) : <p className="text-slate-500">لا توجد بيانات كافية</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="mb-5">
        <h2 className="mb-3 text-lg font-bold">سجل الإنجاز القرائي</h2>
        {metrics.timeline.length === 0 ? (
          <p className="text-slate-500">لا توجد بيانات كافية</p>
        ) : (
          <table className="print-table w-full text-xs">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>القصة</th>
                <th>القراءة</th>
                <th>الفهم</th>
                <th>العامة</th>
                <th>التغير</th>
                <th>تسجيل</th>
              </tr>
            </thead>
            <tbody>
              {metrics.timeline.map((row) => (
                <tr key={row.attempt.submissionId} className={row.isBestOverall ? 'print-row-best' : undefined}>
                  <td>{new Date(row.attempt.at).toLocaleDateString('ar-SA')}</td>
                  <td>{row.attempt.storyTitle || '—'}</td>
                  <td>{formatScore(row.attempt.voice)}</td>
                  <td>{formatScore(row.attempt.comprehension)}</td>
                  <td>{formatScore(row.attempt.overall)}{row.isBestOverall ? ' ★' : ''}</td>
                  <td>{formatPoints(row.deltaOverall)}</td>
                  <td>{row.attempt.hasAudio ? 'متوفر' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="print-avoid-break mb-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <h3 className="mb-2 font-bold">أبرز الإنجازات</h3>
          {metrics.achievements.length === 0 ? <p className="text-sm text-slate-600">لا توجد بيانات كافية</p> : (
            <ul className="list-disc space-y-1 pr-5 text-sm">{metrics.achievements.map((item) => <li key={item}>{item}</li>)}</ul>
          )}
        </div>
        <div className="rounded-xl border border-violet-200 bg-violet-50 p-3">
          <h3 className="mb-2 font-bold">التوصيات التعليمية</h3>
          {metrics.recommendations.length === 0 ? <p className="text-sm text-slate-600">لا توجد توصيات مدعومة بالبيانات</p> : (
            <ul className="list-disc space-y-1 pr-5 text-sm">{metrics.recommendations.map((item) => <li key={item}>{item}</li>)}</ul>
          )}
        </div>
      </section>

      <footer className="border-t border-slate-300 pt-3 text-xs text-slate-500">
        تقرير مطبوع محليًا من مكتبة البيان — بدون خدمات PDF خارجية وبدون إعادة تحليل صوتي.
      </footer>
    </div>
  )
}
