'use client'

import React, { useMemo, useState } from 'react'
import Button from '@/components/Button'
import Card from '@/components/Card'
import OnDemandAudioButton from '@/components/analytics/OnDemandAudioButton'
import { ANALYTICS_COLORS } from '@/components/analytics/chartTheme'
import {
  formatPercent,
  formatPoints,
  formatScore,
  improvementLevelColor,
  improvementLevelLabel
} from '@/lib/analytics/improvementEngine'
import { buildStudentPortfolioMetrics } from '@/lib/analytics/portfolio'
import { prepareAndPrint } from '@/lib/analytics/printExport'
import type { ImprovementThresholds, StudentImpactProfile } from '@/lib/analytics/types'
import { DEFAULT_IMPROVEMENT_THRESHOLDS } from '@/lib/analytics/types'
import {
  ArrowRight,
  Award,
  Download,
  Printer,
  Sparkles,
  Target
} from 'lucide-react'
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
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'

type TabKey = 'overview' | 'growth' | 'evidence' | 'report'

type Props = {
  profile: StudentImpactProfile
  peers: StudentImpactProfile[]
  accessCode: string
  role: 'teacher' | 'admin'
  thresholds?: ImprovementThresholds
  onBack: () => void
}

function StatCard({ title, value, hint, tone }: { title: string; value: string; hint?: string; tone: string }) {
  return (
    <Card className="bg-white">
      <p className="text-xs font-semibold text-slate-500">{title}</p>
      <p className={`mt-1 text-xl font-black ${tone}`}>{value}</p>
      {hint ? <p className="text-xs text-slate-400 mt-1">{hint}</p> : null}
    </Card>
  )
}

export default function StudentPortfolio({
  profile,
  peers,
  accessCode,
  role,
  thresholds = DEFAULT_IMPROVEMENT_THRESHOLDS,
  onBack
}: Props) {
  const [tab, setTab] = useState<TabKey>('overview')
  const [storySearch, setStorySearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sortBy, setSortBy] = useState<'date' | 'overall' | 'voice' | 'comprehension'>('date')
  const [sortAsc, setSortAsc] = useState(true)

  const metrics = useMemo(
    () => buildStudentPortfolioMetrics(profile, peers, thresholds),
    [profile, peers, thresholds]
  )

  const journeyData = profile.attempts.map((attempt, index) => ({
    index: index + 1,
    label: `ت${index + 1}`,
    story: attempt.storyTitle || 'قصة',
    at: new Date(attempt.at).toLocaleDateString('ar-SA'),
    voice: attempt.voice,
    comprehension: attempt.comprehension,
    overall: attempt.overall
  }))

  const beforeAfter = [
    {
      metric: 'القراءة الصوتية',
      before: profile.voice.first,
      after: profile.voice.last,
      delta: profile.voice.points
    },
    {
      metric: 'الفهم القرائي',
      before: profile.comprehension.first,
      after: profile.comprehension.last,
      delta: profile.comprehension.points
    },
    {
      metric: 'الأداء العام',
      before: profile.overall.first,
      after: profile.overall.last,
      delta: profile.overall.points
    }
  ]

  const comparisonData = [
    { name: 'الطالبة', value: profile.currentOverall },
    { name: 'متوسط الفصل', value: metrics.classroomAverageOverall },
    { name: 'المستهدف', value: thresholds.masteryMin }
  ]

  const masteryData = [
    {
      name: 'الإتقان',
      value: profile.currentOverall === null ? 0 : Math.min(100, Math.max(0, profile.currentOverall)),
      fill: ANALYTICS_COLORS.improvement
    }
  ]

  const timelineRows = useMemo(() => {
    let rows = [...metrics.timeline]
    if (storySearch.trim()) {
      rows = rows.filter((row) => (row.attempt.storyTitle || '').includes(storySearch.trim()))
    }
    if (dateFrom) {
      const from = Date.parse(`${dateFrom}T00:00:00.000Z`)
      rows = rows.filter((row) => Date.parse(row.attempt.at) >= from)
    }
    if (dateTo) {
      const to = Date.parse(`${dateTo}T23:59:59.999Z`)
      rows = rows.filter((row) => Date.parse(row.attempt.at) <= to)
    }
    rows.sort((a, b) => {
      const direction = sortAsc ? 1 : -1
      const pick = (row: typeof a) => {
        if (sortBy === 'voice') return row.attempt.voice ?? -1
        if (sortBy === 'comprehension') return row.attempt.comprehension ?? -1
        if (sortBy === 'overall') return row.attempt.overall ?? -1
        return Date.parse(row.attempt.at)
      }
      return (pick(a) - pick(b)) * direction
    })
    return rows
  }, [metrics.timeline, storySearch, dateFrom, dateTo, sortBy, sortAsc])

  const exportCsv = () => {
    const header = ['التاريخ', 'القصة', 'القراءة', 'الفهم', 'العام', 'التغير', 'أعلى تقييم']
    const lines = timelineRows.map((row) => [
      new Date(row.attempt.at).toLocaleDateString('ar-SA'),
      row.attempt.storyTitle || '',
      formatScore(row.attempt.voice),
      formatScore(row.attempt.comprehension),
      formatScore(row.attempt.overall),
      formatPoints(row.deltaOverall),
      row.isBestOverall ? 'نعم' : ''
    ].join(','))
    const blob = new Blob([`\uFEFF${[header.join(','), ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `portfolio-${profile.student.name}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const tabs: Array<{ id: TabKey; label: string }> = [
    { id: 'overview', label: 'نظرة عامة' },
    { id: 'growth', label: 'التطور القرائي' },
    { id: 'evidence', label: 'التسجيلات والشواهد' },
    { id: 'report', label: 'التقرير والتوصيات' }
  ]

  return (
    <div className="space-y-5" id="student-reading-portfolio">
      <div className="flex flex-wrap items-start justify-between gap-3 no-print">
        <div>
          <p className="text-sm text-slate-500 mb-1">ملف الإنجاز القرائي للطالبة</p>
          <h2 className="text-2xl md:text-3xl font-black text-ink">{profile.student.name}</h2>
          <p className="text-slate-600 mt-1">
            الصف {profile.student.grade_level ?? '—'} — {profile.student.classroom_name || 'بدون فصل'}
            {profile.student.teacher_name ? ` — ${profile.student.teacher_name}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={onBack} icon={<ArrowRight className="w-4 h-4" />}>العودة إلى تحليلات الفصل</Button>
          <Button variant="ghost" onClick={() => prepareAndPrint()} icon={<Printer className="w-4 h-4" />}>تصدير تقرير الإنجاز القرائي للطالبة</Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 no-print">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-4 py-2 text-sm font-bold border ${tab === item.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {(tab === 'overview' || tab === 'report') ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          <StatCard title="القصص المقروءة (مقيّمة)" value={String(metrics.storiesRead)} tone="text-sky-700" />
          <StatCard title="التسجيلات الصوتية" value={String(profile.recordingCount)} tone="text-blue-700" />
          <StatCard title="التقييمات المكتملة" value={String(profile.gradedCount)} tone="text-violet-700" />
          <StatCard title="أول تقييم" value={profile.firstAt ? new Date(profile.firstAt).toLocaleDateString('ar-SA') : '—'} tone="text-ink" />
          <StatCard title="آخر تقييم" value={profile.lastAt ? new Date(profile.lastAt).toLocaleDateString('ar-SA') : '—'} tone="text-ink" />
          <StatCard title="التقييم الأول / الأخير" value={`${formatScore(profile.overall.first)} → ${formatScore(profile.overall.last)}`} tone="text-teal-700" />
          <StatCard title="أعلى تقييم عام" value={formatScore(metrics.highestOverall)} tone="text-emerald-700" />
          <StatCard title="متوسط التقييمات" value={formatScore(metrics.averageOverall)} tone="text-indigo-700" />
          <StatCard title="مقدار التحسن" value={formatPoints(profile.overall.points)} hint="بالنقاط المئوية" tone="text-green-700" />
          <StatCard title="التحسن النسبي" value={formatPercent(profile.overall.relativePercent)} tone="text-green-700" />
          <StatCard title="مستوى التحسن" value={improvementLevelLabel(profile.level)} tone="text-ink" />
          <StatCard
            title="الإتقان / الفجوة"
            value={`${profile.mastery ? 'متقن' : formatScore(profile.currentOverall)} / ${formatScore(metrics.masteryGap)}`}
            hint={`المستهدف ${thresholds.masteryMin}`}
            tone="text-orange-700"
          />
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <span className="rounded-full px-3 py-1 text-xs font-bold text-white" style={{ backgroundColor: improvementLevelColor(profile.level) }}>
          {improvementLevelLabel(profile.level)}
        </span>
        {profile.sameStoryComparable ? (
          <span className="text-xs text-emerald-700">مقارنة متاحة داخل القصة نفسها</span>
        ) : profile.gradedCount >= 2 ? (
          <span className="text-xs text-amber-700">المقارنة قد تكون عبر قصص مختلفة؛ فسّر بحذر</span>
        ) : (
          <span className="text-xs text-slate-500">بيانات غير كافية لاحتساب التحسن</span>
        )}
      </div>

      {tab === 'overview' || tab === 'growth' ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Card>
            <h3 className="font-bold text-ink mb-3">رحلة التطور القرائي</h3>
            <div className="h-72" dir="ltr">
              {journeyData.length === 0 ? (
                <p className="text-center text-slate-500 py-16">لا توجد بيانات كافية</p>
              ) : (
                <ResponsiveContainer>
                  <LineChart data={journeyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip
                      formatter={(value: number, name: string) => [value, name]}
                      labelFormatter={(_, payload) => {
                        const point = payload?.[0]?.payload
                        return point ? `${point.story} — ${point.at}` : ''
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="voice" name="دقة القراءة" stroke={ANALYTICS_COLORS.voice} strokeWidth={3} />
                    <Line type="monotone" dataKey="comprehension" name="الفهم القرائي" stroke={ANALYTICS_COLORS.comprehension} strokeWidth={3} />
                    <Line type="monotone" dataKey="overall" name="الأداء العام" stroke={ANALYTICS_COLORS.overall} strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card>
            <h3 className="font-bold text-ink mb-3">مقارنة قبل وبعد</h3>
            <div className="h-72" dir="ltr">
              {beforeAfter.every((row) => row.before === null && row.after === null) ? (
                <p className="text-center text-slate-500 py-16">لا توجد بيانات كافية</p>
              ) : (
                <ResponsiveContainer>
                  <BarChart data={beforeAfter}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="metric" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="before" name="قبل" fill={ANALYTICS_COLORS.muted} />
                    <Bar dataKey="after" name="بعد" fill={ANALYTICS_COLORS.improvement} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3 text-xs text-center">
              {beforeAfter.map((row) => (
                <div key={row.metric} className="rounded-lg bg-slate-50 p-2">
                  <p className="text-slate-500">{row.metric}</p>
                  <p className="font-bold">{formatPoints(row.delta)}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="font-bold text-ink mb-3">مقارنة الطالبة بمتوسط الفصل</h3>
            <p className="text-xs text-slate-500 mb-2">متوسط مجهّل لـ {metrics.classroomPeerCount} مشاركة مكافئة دون إظهار أسماء الأخريات.</p>
            <div className="h-64" dir="ltr">
              {comparisonData.every((row) => row.value === null) ? (
                <p className="text-center text-slate-500 py-16">لا توجد بيانات كافية</p>
              ) : (
                <ResponsiveContainer>
                  <BarChart data={comparisonData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Bar dataKey="value" name="المستوى">
                      {comparisonData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={
                            entry.name === 'الطالبة'
                              ? ANALYTICS_COLORS.voice
                              : entry.name === 'المستهدف'
                                ? ANALYTICS_COLORS.improvement
                                : ANALYTICS_COLORS.comprehension
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card>
            <h3 className="font-bold text-ink mb-3">تطور المشاركة</h3>
            <div className="h-64" dir="ltr">
              {metrics.participationByMonth.length === 0 ? (
                <p className="text-center text-slate-500 py-16">لا توجد بيانات كافية</p>
              ) : (
                <ResponsiveContainer>
                  <BarChart data={metrics.participationByMonth}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" hide />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="attempts" name="المشاركات" fill={ANALYTICS_COLORS.voice} />
                    <Bar dataKey="stories" name="القصص" fill={ANALYTICS_COLORS.comprehension} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card className="xl:col-span-2">
            <h3 className="font-bold text-ink mb-3 flex items-center gap-2"><Target className="w-4 h-4" /> مؤشر الإتقان</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="h-56" dir="ltr">
                <ResponsiveContainer>
                  <RadialBarChart innerRadius="60%" outerRadius="100%" data={masteryData} startAngle={90} endAngle={-270}>
                    <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                    <RadialBar background dataKey="value" cornerRadius={8} />
                    <Tooltip />
                  </RadialBarChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-sm">
                <p>المستوى الحالي: <b>{formatScore(profile.currentOverall)}</b></p>
                <p>المستوى المستهدف: <b>{thresholds.masteryMin}</b></p>
                <p>الفجوة المتبقية: <b>{formatScore(metrics.masteryGap)}</b></p>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'evidence' || tab === 'report' ? (
        <div className="space-y-4">
          <Card>
            <h3 className="font-bold text-ink mb-4">استمع إلى رحلة التحسن</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {metrics.evidence.map((item) => (
                <div key={item.kind} className="rounded-xl border border-slate-200 p-3">
                  <p className="font-bold text-ink mb-1">{item.label}</p>
                  {item.attempt ? (
                    <>
                      <p className="text-xs text-slate-500">{item.attempt.storyTitle || 'قصة'} — {new Date(item.attempt.at).toLocaleDateString('ar-SA')}</p>
                      <p className="text-sm font-semibold mt-1">درجة القراءة: {formatScore(item.attempt.voice)}</p>
                      <div className="mt-2">
                        <OnDemandAudioButton
                          submissionId={item.attempt.submissionId}
                          hasAudio={item.attempt.hasAudio}
                          accessCode={accessCode}
                          role={role}
                          label="تشغيل / إيقاف"
                        />
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-slate-400">لا توجد بيانات كافية</p>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
              <h3 className="font-bold text-ink">سجل الإنجاز القرائي</h3>
              <div className="flex flex-wrap gap-2 no-print">
                <input className="rounded-xl border px-3 py-2 text-sm" placeholder="بحث باسم القصة" value={storySearch} onChange={(e) => setStorySearch(e.target.value)} />
                <input type="date" className="rounded-xl border px-3 py-2 text-sm" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
                <input type="date" className="rounded-xl border px-3 py-2 text-sm" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
                <select className="rounded-xl border px-3 py-2 text-sm" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
                  <option value="date">التاريخ</option>
                  <option value="overall">الدرجة العامة</option>
                  <option value="voice">درجة القراءة</option>
                  <option value="comprehension">درجة الفهم</option>
                </select>
                <Button size="sm" variant="ghost" onClick={() => setSortAsc((prev) => !prev)}>{sortAsc ? 'تصاعدي' : 'تنازلي'}</Button>
                <Button size="sm" variant="ghost" icon={<Download className="w-4 h-4" />} onClick={exportCsv}>CSV</Button>
              </div>
            </div>
            {timelineRows.length === 0 ? (
              <p className="text-center text-slate-500 py-8">لا توجد بيانات كافية</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 text-right">التاريخ</th>
                      <th className="px-3 py-2 text-right">القصة</th>
                      <th className="px-3 py-2 text-right">القراءة</th>
                      <th className="px-3 py-2 text-right">الفهم</th>
                      <th className="px-3 py-2 text-right">العامة</th>
                      <th className="px-3 py-2 text-right">التغير</th>
                      <th className="px-3 py-2 text-right">التسجيل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {timelineRows.map((row) => (
                      <tr
                        key={row.attempt.submissionId}
                        className={`border-t ${row.isBestOverall ? 'bg-emerald-50' : row.trend === 'down' ? 'bg-rose-50/40' : row.trend === 'up' ? 'bg-green-50/40' : ''}`}
                      >
                        <td className="px-3 py-2">{new Date(row.attempt.at).toLocaleDateString('ar-SA')}</td>
                        <td className="px-3 py-2">{row.attempt.storyTitle || '—'}</td>
                        <td className="px-3 py-2">{formatScore(row.attempt.voice)}</td>
                        <td className="px-3 py-2">{formatScore(row.attempt.comprehension)}</td>
                        <td className="px-3 py-2 font-bold">{formatScore(row.attempt.overall)}{row.isBestOverall ? ' ★' : ''}</td>
                        <td className="px-3 py-2">{formatPoints(row.deltaOverall)}</td>
                        <td className="px-3 py-2">
                          <OnDemandAudioButton
                            submissionId={row.attempt.submissionId}
                            hasAudio={row.attempt.hasAudio}
                            accessCode={accessCode}
                            role={role}
                            label="تشغيل"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      ) : null}

      {tab === 'report' ? (
        <div className="space-y-4">
          <Card>
            <h3 className="font-bold text-ink mb-3 flex items-center gap-2"><Sparkles className="w-4 h-4" /> التوصيات التعليمية</h3>
            {metrics.recommendations.length === 0 ? (
              <p className="text-slate-500 text-sm">لا توجد توصيات مدعومة بالبيانات الحالية.</p>
            ) : (
              <ul className="list-disc pr-5 space-y-1 text-sm">
                {metrics.recommendations.map((tip) => <li key={tip}>{tip}</li>)}
              </ul>
            )}
            <p className="text-xs text-slate-400 mt-3">التوصيات قواعدية من الدرجات الفعلية فقط، دون استنتاج الطلاقة أو التنغيم أو السرعة.</p>
          </Card>

          <Card>
            <h3 className="font-bold text-ink mb-3 flex items-center gap-2"><Award className="w-4 h-4" /> أبرز الإنجازات</h3>
            {metrics.achievements.length === 0 ? (
              <p className="text-slate-500 text-sm">لا توجد بيانات كافية.</p>
            ) : (
              <ul className="list-disc pr-5 space-y-1 text-sm">
                {metrics.achievements.map((item) => <li key={item}>{item}</li>)}
              </ul>
            )}
          </Card>

          <div className="rounded-2xl border bg-white p-5 print-report">
            <img src="/logow.png" alt="البيان" className="h-14 w-auto mb-3" />
            <h3 className="text-xl font-black mb-2">تقرير قياس أثر مكتبة البيان في تحسين الأداء القرائي للطالبة</h3>
            <p className="text-sm text-slate-600">اسم الطالبة: {profile.student.name}</p>
            <p className="text-sm text-slate-600">الصف/الفصل: {profile.student.grade_level ?? '—'} / {profile.student.classroom_name || '—'}</p>
            <p className="text-sm text-slate-600">الفترة: {profile.firstAt ? new Date(profile.firstAt).toLocaleDateString('ar-SA') : '—'} → {profile.lastAt ? new Date(profile.lastAt).toLocaleDateString('ar-SA') : '—'}</p>
            <p className="text-sm text-slate-600">المشاركات/التسجيلات: {profile.gradedCount} / {profile.recordingCount}</p>
            <p className="text-sm text-slate-600">الأول→الأخير: {formatScore(profile.overall.first)} → {formatScore(profile.overall.last)}</p>
            <p className="text-sm text-slate-600">التحسن: {formatPoints(profile.overall.points)} | النسبي: {formatPercent(profile.overall.relativePercent)}</p>
            <p className="text-sm text-slate-600">الإتقان: {profile.mastery ? 'نعم' : 'لا'} | الفجوة: {formatScore(metrics.masteryGap)}</p>
            <p className="text-xs text-slate-400 mt-3">تاريخ الإصدار: {new Date().toLocaleString('ar-SA')}</p>
            <p className="text-xs text-slate-400 mt-1">التقرير مستند إلى درجات مخزّنة فعلية فقط، دون نسب تقديرية ودون ادعاء سببية حصرية.</p>
          </div>
        </div>
      ) : null}
    </div>
  )
}
