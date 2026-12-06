'use client'

import React from 'react'
import Card from '@/components/Card'
import { formatPercent, formatPoints, formatScore } from '@/lib/analytics/improvementEngine'
import type { ImpactKpis } from '@/lib/analytics/types'
import {
  Activity,
  CheckCircle,
  GraduationCap,
  HelpCircle,
  LineChart,
  Mic,
  Sparkles,
  TrendingUp,
  Users
} from 'lucide-react'

function MetricCard({
  title,
  value,
  hint,
  icon,
  tone
}: {
  title: string
  value: string
  hint?: string
  icon: React.ReactNode
  tone: string
}) {
  return (
    <Card className="bg-white">
      <div className="flex items-start gap-3">
        <div className={`rounded-xl p-2 ${tone}`}>{icon}</div>
        <div>
          <p className="text-sm font-semibold text-slate-500">{title}</p>
          <p className="text-2xl font-black text-ink mt-1">{value}</p>
          {hint ? <p className="text-xs text-slate-500 mt-1">{hint}</p> : null}
        </div>
      </div>
    </Card>
  )
}

export default function KpiGrid({ kpis }: { kpis: ImpactKpis }) {
  const avg = kpis.averages
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <MetricCard title="الطالبات المسجلات" value={String(kpis.registeredStudents)} icon={<Users className="w-5 h-5" />} tone="bg-sky-50 text-sky-700" />
      <MetricCard title="الطالبات المشاركات" value={String(kpis.participatingStudents)} icon={<Activity className="w-5 h-5" />} tone="bg-indigo-50 text-indigo-700" />
      <MetricCard title="التسجيلات الصوتية" value={String(kpis.audioRecordings)} icon={<Mic className="w-5 h-5" />} tone="bg-blue-50 text-blue-700" />
      <MetricCard title="التسجيلات المقيّمة" value={String(kpis.gradedRecordings)} icon={<CheckCircle className="w-5 h-5" />} tone="bg-violet-50 text-violet-700" />
      <MetricCard title="مشمولات قياس التحسن" value={String(kpis.eligibleForImprovement)} hint="طالبتان فأكثر بتقييم صالح" icon={<LineChart className="w-5 h-5" />} tone="bg-emerald-50 text-emerald-700" />
      <MetricCard title="متوسط دقة القراءة أولًا/أخيرًا" value={`${formatScore(avg.firstVoice)} → ${formatScore(avg.lastVoice)}`} hint={`على ${avg.eligibleCount} طالبة مؤهلة`} icon={<Sparkles className="w-5 h-5" />} tone="bg-blue-50 text-blue-700" />
      <MetricCard title="متوسط الفهم أولًا/أخيرًا" value={`${formatScore(avg.firstComprehension)} → ${formatScore(avg.lastComprehension)}`} hint={`على ${avg.eligibleCount} طالبة مؤهلة`} icon={<GraduationCap className="w-5 h-5" />} tone="bg-violet-50 text-violet-700" />
      <MetricCard title="متوسط الأداء العام أولًا/أخيرًا" value={`${formatScore(avg.firstOverall)} → ${formatScore(avg.lastOverall)}`} hint={`على ${avg.eligibleCount} طالبة مؤهلة`} icon={<TrendingUp className="w-5 h-5" />} tone="bg-teal-50 text-teal-700" />
      <MetricCard title="متوسط مقدار التحسن" value={formatPoints(avg.avgPoints)} hint="بالنقاط المئوية" icon={<TrendingUp className="w-5 h-5" />} tone="bg-green-50 text-green-700" />
      <MetricCard title="متوسط التحسن النسبي" value={formatPercent(avg.avgRelative)} hint={`محسوب لـ ${avg.relativeComputableCount} طالبة (بدون قسمة على صفر)`} icon={<LineChart className="w-5 h-5" />} tone="bg-green-50 text-green-700" />
      <MetricCard title="نسبة من تحسن أداؤهن" value={avg.improvedShare === null ? 'لا توجد بيانات كافية' : `${avg.improvedShare}%`} icon={<Sparkles className="w-5 h-5" />} tone="bg-emerald-50 text-emerald-700" />
      <MetricCard title="نسبة الإتقان / المحتاجات للدعم" value={`${kpis.masteryCount} / ${kpis.needsSupportCount}`} hint={avg.masteryShare === null ? 'لا توجد بيانات كافية' : `إتقان ${avg.masteryShare}%`} icon={<HelpCircle className="w-5 h-5" />} tone="bg-orange-50 text-orange-700" />
    </div>
  )
}
