'use client'

import React from 'react'
import Card from '@/components/Card'
import { ANALYTICS_COLORS } from '@/components/analytics/chartTheme'
import PrintChartSurface, { PRINT_CHART_HEIGHT, PRINT_CHART_WIDTH } from '@/components/analytics/PrintChartSurface'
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
  empty,
  forPrint
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
  empty?: boolean
  forPrint?: boolean
}) {
  if (empty) return <EmptyChart title={title} />
  return (
    <Card className={forPrint ? 'print-avoid-break' : undefined}>
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      {subtitle ? <p className="text-xs text-slate-500 mt-1 mb-4">{subtitle}</p> : <div className="mb-4" />}
      <div className={forPrint ? undefined : 'h-72 w-full'} dir="ltr">
        {children}
      </div>
    </Card>
  )
}

function ChartShell({
  forPrint,
  children
}: {
  forPrint: boolean
  children: React.ReactElement
}) {
  if (forPrint) {
    return <PrintChartSurface>{children}</PrintChartSurface>
  }
  return <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
}

export default function ImpactCharts({
  analysis,
  forPrint = false
}: {
  analysis: ImpactAnalysisResult
  forPrint?: boolean
}) {
  const skill = analysis.skillSeries
  const monthly = analysis.monthlyTrend
  const groups = analysis.groupComparisons
  const levels = analysis.levelDistribution.filter((item) => item.count > 0)
  const scatter = analysis.recordingsVsImprovement.filter((item) => item.points !== null)
  const performance = analysis.currentPerformanceDistribution.filter((item) => item.count > 0)
  const transitions = analysis.transitions
  const animate = !forPrint
  const chartSize = forPrint
    ? { width: PRINT_CHART_WIDTH, height: PRINT_CHART_HEIGHT }
    : undefined

  return (
    <div className={`grid grid-cols-1 gap-4 ${forPrint ? '' : 'xl:grid-cols-2'}`}>
      <ChartCard
        forPrint={forPrint}
        title="منحنى تطور دقة القراءة الصوتية"
        subtitle="كل نقطة تعرض متوسط الطالبات الحاضرات في ذلك الترتيب، وليس تحسنًا فرديًا مؤكدًا"
        empty={skill.every((point) => point.voice === null)}
      >
        <ChartShell forPrint={forPrint}>
          <LineChart data={skill} {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis domain={[0, 100]} />
            {!forPrint ? <Tooltip formatter={(value: number, _n, item) => [`${value} (طالبات: ${item.payload.students})`, 'دقة القراءة']} /> : null}
            <Legend />
            <Line type="monotone" dataKey="voice" name="القراءة الصوتية" stroke={ANALYTICS_COLORS.voice} strokeWidth={3} dot isAnimationActive={animate} />
          </LineChart>
        </ChartShell>
      </ChartCard>

      <ChartCard
        forPrint={forPrint}
        title="منحنى تطور الفهم القرائي"
        subtitle="المتوسط الجماعي حسب ترتيب التقييم مع عدد الطالبات الممثلات"
        empty={skill.every((point) => point.comprehension === null)}
      >
        <ChartShell forPrint={forPrint}>
          <LineChart data={skill} {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis domain={[0, 100]} />
            {!forPrint ? <Tooltip formatter={(value: number, _n, item) => [`${value} (طالبات: ${item.payload.students})`, 'الفهم القرائي']} /> : null}
            <Legend />
            <Line type="monotone" dataKey="comprehension" name="الفهم القرائي" stroke={ANALYTICS_COLORS.comprehension} strokeWidth={3} dot isAnimationActive={animate} />
          </LineChart>
        </ChartShell>
      </ChartCard>

      <ChartCard
        forPrint={forPrint}
        title="منحنى تطور الأداء العام"
        subtitle="متوسط (القراءة + الفهم) عند توفرهما معًا"
        empty={skill.every((point) => point.overall === null)}
      >
        <ChartShell forPrint={forPrint}>
          <LineChart data={skill} {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis domain={[0, 100]} />
            {!forPrint ? <Tooltip formatter={(value: number, _n, item) => [`${value} (طالبات: ${item.payload.students})`, 'الأداء العام']} /> : null}
            <Legend />
            <Line type="monotone" dataKey="overall" name="الأداء العام" stroke={ANALYTICS_COLORS.overall} strokeWidth={3} dot isAnimationActive={animate} />
          </LineChart>
        </ChartShell>
      </ChartCard>

      <ChartCard forPrint={forPrint} title="رسم موحد للمؤشرات الثلاثة" empty={skill.length === 0}>
        <ChartShell forPrint={forPrint}>
          <ComposedChart data={skill} {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis domain={[0, 100]} />
            <Legend />
            {!forPrint ? <Tooltip /> : null}
            <Line type="monotone" dataKey="voice" name="القراءة" stroke={ANALYTICS_COLORS.voice} strokeWidth={2} isAnimationActive={animate} />
            <Line type="monotone" dataKey="comprehension" name="الفهم" stroke={ANALYTICS_COLORS.comprehension} strokeWidth={2} isAnimationActive={animate} />
            <Line type="monotone" dataKey="overall" name="العام" stroke={ANALYTICS_COLORS.overall} strokeWidth={2} isAnimationActive={animate} />
          </ComposedChart>
        </ChartShell>
      </ChartCard>

      <ChartCard forPrint={forPrint} title="مقارنة التقييم الأول والأخير حسب الصف/الفصل" empty={groups.length === 0}>
        <ChartShell forPrint={forPrint}>
          <BarChart data={groups} {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" hide />
            <YAxis domain={[0, 100]} />
            <Legend />
            {!forPrint ? <Tooltip /> : null}
            <Bar dataKey="firstOverall" name="الأول" fill={ANALYTICS_COLORS.muted} isAnimationActive={animate} />
            <Bar dataKey="lastOverall" name="الأخير" fill={ANALYTICS_COLORS.improvement} isAnimationActive={animate} />
          </BarChart>
        </ChartShell>
      </ChartCard>

      <ChartCard forPrint={forPrint} title="مقارنة نسبة التحسن بين الصفوف والفصول" empty={groups.every((g) => g.avgPoints === null)}>
        <ChartShell forPrint={forPrint}>
          <BarChart data={groups} {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" hide />
            <YAxis />
            <Legend />
            {!forPrint ? <Tooltip /> : null}
            <Bar dataKey="avgPoints" name="متوسط نقاط التحسن" fill={ANALYTICS_COLORS.improvement} isAnimationActive={animate} />
          </BarChart>
        </ChartShell>
      </ChartCard>

      <ChartCard forPrint={forPrint} title="توزيع الطالبات حسب مستوى التحسن" empty={levels.length === 0}>
        <ChartShell forPrint={forPrint}>
          <BarChart data={levels.map((item) => ({ ...item, label: improvementLevelLabel(item.level) }))} {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis allowDecimals={false} />
            <Legend />
            {!forPrint ? <Tooltip /> : null}
            <Bar dataKey="count" name="العدد" isAnimationActive={animate}>
              {levels.map((item) => (
                <Cell key={item.level} fill={improvementLevelColor(item.level)} />
              ))}
            </Bar>
          </BarChart>
        </ChartShell>
      </ChartCard>

      <ChartCard forPrint={forPrint} title="تطور الأداء والمشاركة شهريًا" empty={monthly.length === 0}>
        <ChartShell forPrint={forPrint}>
          <ComposedChart data={monthly} {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis yAxisId="left" domain={[0, 100]} />
            <YAxis yAxisId="right" orientation="right" allowDecimals={false} />
            <Legend />
            {!forPrint ? <Tooltip /> : null}
            <Line yAxisId="left" type="monotone" dataKey="overallAvg" name="متوسط الأداء" stroke={ANALYTICS_COLORS.overall} isAnimationActive={animate} />
            <Bar yAxisId="right" dataKey="students" name="عدد الطالبات" fill={ANALYTICS_COLORS.muted} isAnimationActive={animate} />
          </ComposedChart>
        </ChartShell>
      </ChartCard>

      <ChartCard forPrint={forPrint} title="العلاقة بين عدد التسجيلات والتحسن" empty={scatter.length === 0}>
        <ChartShell forPrint={forPrint}>
          <ScatterChart {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" dataKey="recordings" name="التسجيلات" allowDecimals={false} />
            <YAxis type="number" dataKey="points" name="التحسن" />
            {!forPrint ? <Tooltip cursor={{ strokeDasharray: '3 3' }} /> : null}
            <Scatter data={scatter} fill={ANALYTICS_COLORS.voice} isAnimationActive={animate} />
          </ScatterChart>
        </ChartShell>
      </ChartCard>

      <ChartCard forPrint={forPrint} title="توزيع مستويات الأداء الحالية" empty={performance.length === 0}>
        <ChartShell forPrint={forPrint}>
          <BarChart data={performance} {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="range" />
            <YAxis allowDecimals={false} />
            <Legend />
            {!forPrint ? <Tooltip /> : null}
            <Bar dataKey="count" name="العدد" fill={ANALYTICS_COLORS.comprehension} isAnimationActive={animate} />
          </BarChart>
        </ChartShell>
      </ChartCard>

      <ChartCard forPrint={forPrint} title="الانتقال بين مستويات الأداء قبل وبعد" empty={transitions.length === 0}>
        <ChartShell forPrint={forPrint}>
          <BarChart data={transitions.map((item) => ({ ...item, label: `${item.from} → ${item.to}` }))} {...chartSize}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" hide />
            <YAxis allowDecimals={false} />
            <Legend />
            {!forPrint ? <Tooltip /> : null}
            <Bar dataKey="count" name="عدد الطالبات" fill={ANALYTICS_COLORS.support} isAnimationActive={animate} />
          </BarChart>
        </ChartShell>
      </ChartCard>
    </div>
  )
}
