'use client'

import React from 'react'
import Card from '@/components/Card'
import { ANALYTICS_COLORS } from '@/components/analytics/chartTheme'
import { improvementLevelColor, improvementLevelLabel } from '@/lib/analytics/improvementEngine'
import type { ImpactAnalysisResult } from '@/lib/analytics/types'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'

function EmptyChart({ title }: { title: string }) {
  return (
    <Card>
      <h3 className="text-lg font-bold text-ink mb-2">{title}</h3>
      <p className="text-slate-500 text-sm py-10 text-center">لا توجد بيانات كافية</p>
    </Card>
  )
}

function ChartCard({
  title,
  subtitle,
  children,
  empty
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
  empty?: boolean
}) {
  if (empty) return <EmptyChart title={title} />
  return (
    <Card>
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      {subtitle ? <p className="text-xs text-slate-500 mt-1 mb-4">{subtitle}</p> : <div className="mb-4" />}
      <div className="h-72 w-full" dir="ltr">
        {children}
      </div>
    </Card>
  )
}

export default function ImpactCharts({ analysis }: { analysis: ImpactAnalysisResult }) {
  const skill = analysis.skillSeries
  const monthly = analysis.monthlyTrend
  const groups = analysis.groupComparisons
  const levels = analysis.levelDistribution.filter((item) => item.count > 0)
  const scatter = analysis.recordingsVsImprovement.filter((item) => item.points !== null)
  const performance = analysis.currentPerformanceDistribution.filter((item) => item.count > 0)
  const transitions = analysis.transitions

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <ChartCard
        title="منحنى تطور دقة القراءة الصوتية"
        subtitle="كل نقطة تعرض متوسط الطالبات الحاضرات في ذلك الترتيب، وليس تحسنًا فرديًا مؤكدًا"
        empty={skill.every((point) => point.voice === null)}
      >
        <ResponsiveContainer>
          <LineChart data={skill}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis domain={[0, 100]} />
            <Tooltip formatter={(value: number, _n, item) => [`${value} (طالبات: ${item.payload.students})`, 'دقة القراءة']} />
            <Line type="monotone" dataKey="voice" name="القراءة الصوتية" stroke={ANALYTICS_COLORS.voice} strokeWidth={3} dot />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="منحنى تطور الفهم القرائي"
        subtitle="المتوسط الجماعي حسب ترتيب التقييم مع عدد الطالبات الممثلات"
        empty={skill.every((point) => point.comprehension === null)}
      >
        <ResponsiveContainer>
          <LineChart data={skill}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis domain={[0, 100]} />
            <Tooltip formatter={(value: number, _n, item) => [`${value} (طالبات: ${item.payload.students})`, 'الفهم القرائي']} />
            <Line type="monotone" dataKey="comprehension" name="الفهم القرائي" stroke={ANALYTICS_COLORS.comprehension} strokeWidth={3} dot />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="منحنى تطور الأداء العام"
        subtitle="متوسط (القراءة + الفهم) عند توفرهما معًا"
        empty={skill.every((point) => point.overall === null)}
      >
        <ResponsiveContainer>
          <LineChart data={skill}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis domain={[0, 100]} />
            <Tooltip formatter={(value: number, _n, item) => [`${value} (طالبات: ${item.payload.students})`, 'الأداء العام']} />
            <Line type="monotone" dataKey="overall" name="الأداء العام" stroke={ANALYTICS_COLORS.overall} strokeWidth={3} dot />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="رسم موحد للمؤشرات الثلاثة" empty={skill.length === 0}>
        <ResponsiveContainer>
          <ComposedChart data={skill}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis domain={[0, 100]} />
            <Legend />
            <Tooltip />
            <Line type="monotone" dataKey="voice" name="القراءة" stroke={ANALYTICS_COLORS.voice} strokeWidth={2} />
            <Line type="monotone" dataKey="comprehension" name="الفهم" stroke={ANALYTICS_COLORS.comprehension} strokeWidth={2} />
            <Line type="monotone" dataKey="overall" name="العام" stroke={ANALYTICS_COLORS.overall} strokeWidth={2} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="مقارنة التقييم الأول والأخير حسب الصف/الفصل" empty={groups.length === 0}>
        <ResponsiveContainer>
          <BarChart data={groups}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" hide />
            <YAxis domain={[0, 100]} />
            <Legend />
            <Tooltip />
            <Bar dataKey="firstOverall" name="الأول" fill={ANALYTICS_COLORS.muted} />
            <Bar dataKey="lastOverall" name="الأخير" fill={ANALYTICS_COLORS.improvement} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="مقارنة نسبة التحسن بين الصفوف والفصول" empty={groups.every((g) => g.avgPoints === null)}>
        <ResponsiveContainer>
          <BarChart data={groups}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" hide />
            <YAxis />
            <Tooltip />
            <Bar dataKey="avgPoints" name="متوسط نقاط التحسن" fill={ANALYTICS_COLORS.improvement} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="توزيع الطالبات حسب مستوى التحسن" empty={levels.length === 0}>
        <ResponsiveContainer>
          <BarChart data={levels.map((item) => ({ ...item, label: improvementLevelLabel(item.level) }))}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name="العدد">
              {levels.map((item) => (
                <Cell key={item.level} fill={improvementLevelColor(item.level)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="تطور الأداء والمشاركة شهريًا" empty={monthly.length === 0}>
        <ResponsiveContainer>
          <ComposedChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis yAxisId="left" domain={[0, 100]} />
            <YAxis yAxisId="right" orientation="right" allowDecimals={false} />
            <Legend />
            <Tooltip />
            <Line yAxisId="left" type="monotone" dataKey="overallAvg" name="متوسط الأداء" stroke={ANALYTICS_COLORS.overall} />
            <Bar yAxisId="right" dataKey="students" name="عدد الطالبات" fill={ANALYTICS_COLORS.muted} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="العلاقة بين عدد التسجيلات والتحسن" empty={scatter.length === 0}>
        <ResponsiveContainer>
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" dataKey="recordings" name="التسجيلات" allowDecimals={false} />
            <YAxis type="number" dataKey="points" name="التحسن" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} />
            <Scatter data={scatter} fill={ANALYTICS_COLORS.voice} />
          </ScatterChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="توزيع مستويات الأداء الحالية" empty={performance.length === 0}>
        <ResponsiveContainer>
          <BarChart data={performance}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="range" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name="العدد" fill={ANALYTICS_COLORS.comprehension} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="الانتقال بين مستويات الأداء قبل وبعد" empty={transitions.length === 0}>
        <ResponsiveContainer>
          <BarChart data={transitions.map((item) => ({ ...item, label: `${item.from} → ${item.to}` }))}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" hide />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name="عدد الطالبات" fill={ANALYTICS_COLORS.support} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  )
}
