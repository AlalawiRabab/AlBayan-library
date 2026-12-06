'use client'

import React from 'react'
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
import type { StudentImpactProfile } from '@/lib/analytics/types'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

type Props = {
  profile: StudentImpactProfile
  accessCode: string
  role: 'teacher' | 'admin'
  onOpenPortfolio?: () => void
}

export default function StudentImpactCard({ profile, accessCode, role, onOpenPortfolio }: Props) {
  const chartData = profile.attempts.map((attempt, index) => ({
    label: `${index + 1}`,
    voice: attempt.voice,
    comprehension: attempt.comprehension,
    overall: attempt.overall
  }))

  return (
    <Card className="bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-xl font-black text-ink">
            {onOpenPortfolio ? (
              <button type="button" className="hover:underline text-primary-700" onClick={onOpenPortfolio}>
                {profile.student.name}
              </button>
            ) : profile.student.name}
          </h3>
          <p className="text-sm text-slate-500">
            الصف {profile.student.grade_level ?? '—'} — {profile.student.classroom_name || 'بدون فصل'}
            {profile.student.teacher_name ? ` — ${profile.student.teacher_name}` : ''}
          </p>
        </div>
        <span className="rounded-full px-3 py-1 text-xs font-bold text-white" style={{ backgroundColor: improvementLevelColor(profile.level) }}>
          {improvementLevelLabel(profile.level)}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-4">
        <div><p className="text-slate-500">عدد التسجيلات المقيّمة</p><p className="font-bold">{profile.gradedCount}</p></div>
        <div><p className="text-slate-500">أول تقييم</p><p className="font-bold">{profile.firstAt ? new Date(profile.firstAt).toLocaleDateString('ar-SA') : '—'}</p></div>
        <div><p className="text-slate-500">آخر تقييم</p><p className="font-bold">{profile.lastAt ? new Date(profile.lastAt).toLocaleDateString('ar-SA') : '—'}</p></div>
        <div><p className="text-slate-500">المستوى الحالي</p><p className="font-bold">{formatScore(profile.currentOverall)}</p></div>
        <div><p className="text-slate-500">القراءة قبل/بعد</p><p className="font-bold">{formatScore(profile.voice.first)} → {formatScore(profile.voice.last)}</p></div>
        <div><p className="text-slate-500">الفهم قبل/بعد</p><p className="font-bold">{formatScore(profile.comprehension.first)} → {formatScore(profile.comprehension.last)}</p></div>
        <div><p className="text-slate-500">العام قبل/بعد</p><p className="font-bold">{formatScore(profile.overall.first)} → {formatScore(profile.overall.last)}</p></div>
        <div><p className="text-slate-500">التحسن</p><p className="font-bold">{formatPoints(profile.primaryPoints)} / {formatPercent(profile.primaryRelative)}</p></div>
      </div>

      {profile.sameStoryComparable ? (
        <p className="text-xs text-emerald-700 mb-3">قابل للمقارنة داخل القصة نفسها.</p>
      ) : profile.gradedCount >= 2 ? (
        <p className="text-xs text-amber-700 mb-3">المقارنة عبر قصص مختلفة؛ فسّر النتائج بحذر.</p>
      ) : null}

      <div className="h-56 mb-4" dir="ltr">
        {chartData.length === 0 ? (
          <p className="text-center text-slate-500 py-16">لا توجد بيانات كافية</p>
        ) : (
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Line type="monotone" dataKey="voice" name="القراءة" stroke={ANALYTICS_COLORS.voice} strokeWidth={2} />
              <Line type="monotone" dataKey="comprehension" name="الفهم" stroke={ANALYTICS_COLORS.comprehension} strokeWidth={2} />
              <Line type="monotone" dataKey="overall" name="العام" stroke={ANALYTICS_COLORS.overall} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <OnDemandAudioButton
          submissionId={profile.firstSubmissionId}
          hasAudio={profile.firstHasAudio}
          accessCode={accessCode}
          role={role}
          label="تشغيل أول تسجيل"
        />
        <OnDemandAudioButton
          submissionId={profile.lastSubmissionId}
          hasAudio={profile.lastHasAudio}
          accessCode={accessCode}
          role={role}
          label="تشغيل آخر تسجيل"
        />
      </div>
    </Card>
  )
}
