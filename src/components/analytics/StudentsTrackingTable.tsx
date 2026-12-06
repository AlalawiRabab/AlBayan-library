'use client'

import React, { useMemo, useState } from 'react'
import Button from '@/components/Button'
import {
  formatPoints,
  formatScore,
  improvementLevelColor,
  improvementLevelLabel
} from '@/lib/analytics/improvementEngine'
import type { StudentImpactProfile } from '@/lib/analytics/types'
import { Download } from 'lucide-react'

type SortKey =
  | 'name'
  | 'grade'
  | 'recordings'
  | 'firstVoice'
  | 'lastVoice'
  | 'voiceDelta'
  | 'compDelta'
  | 'overallDelta'
  | 'level'

type Props = {
  profiles: StudentImpactProfile[]
  onOpenDetails: (studentId: string) => void
  nameSearch?: string
  onNameSearchChange?: (value: string) => void
}

export default function StudentsTrackingTable({ profiles, onOpenDetails, nameSearch = '', onNameSearchChange }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('overallDelta')
  const [ascending, setAscending] = useState(false)
  const [localSearch, setLocalSearch] = useState('')

  const searchValue = onNameSearchChange ? nameSearch : localSearch
  const setSearchValue = onNameSearchChange || setLocalSearch

  const sorted = useMemo(() => {
    const filtered = profiles.filter((profile) =>
      !searchValue.trim() || profile.student.name.includes(searchValue.trim())
    )
    const copy = [...filtered]
    copy.sort((a, b) => {
      const direction = ascending ? 1 : -1
      const valueOf = (profile: StudentImpactProfile): string | number => {
        switch (sortKey) {
          case 'name':
            return profile.student.name
          case 'grade':
            return profile.student.grade_level ?? -1
          case 'recordings':
            return profile.gradedCount
          case 'firstVoice':
            return profile.voice.first ?? -1
          case 'lastVoice':
            return profile.voice.last ?? -1
          case 'voiceDelta':
            return profile.voice.points ?? -999
          case 'compDelta':
            return profile.comprehension.points ?? -999
          case 'level':
            return profile.level
          default:
            return profile.overall.points ?? -999
        }
      }
      const left = valueOf(a)
      const right = valueOf(b)
      if (typeof left === 'string' && typeof right === 'string') return left.localeCompare(right, 'ar') * direction
      return ((left as number) - (right as number)) * direction
    })
    return copy
  }, [profiles, sortKey, ascending, searchValue])

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setAscending((prev) => !prev)
    else {
      setSortKey(key)
      setAscending(key === 'name' || key === 'level')
    }
  }

  const exportCsv = () => {
    const header = [
      'الاسم', 'الصف', 'الفصل', 'عدد التسجيلات', 'القراءة الأولى', 'القراءة الأخيرة',
      'تحسن القراءة', 'تحسن الفهم', 'تحسن الأداء العام', 'مستوى التحسن'
    ]
    const lines = sorted.map((profile) => [
      profile.student.name,
      profile.student.grade_level ?? '',
      profile.student.classroom_name ?? '',
      profile.gradedCount,
      formatScore(profile.voice.first),
      formatScore(profile.voice.last),
      formatPoints(profile.voice.points),
      formatPoints(profile.comprehension.points),
      formatPoints(profile.overall.points),
      improvementLevelLabel(profile.level)
    ].join(','))
    const blob = new Blob([`\uFEFF${[header.join(','), ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'albayan-impact-students.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  if (profiles.length === 0) {
    return <p className="text-center text-slate-500 py-10">لا توجد بيانات كافية</p>
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm min-w-[220px]"
          placeholder="ابحث عن الطالبة بالاسم..."
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
        />
        <Button size="sm" variant="ghost" icon={<Download className="w-4 h-4" />} onClick={exportCsv}>تصدير CSV</Button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {[
                ['name', 'الاسم'],
                ['grade', 'الصف'],
                ['recordings', 'عدد التسجيلات'],
                ['firstVoice', 'القراءة الأولى'],
                ['lastVoice', 'القراءة الأخيرة'],
                ['voiceDelta', 'تحسن القراءة'],
                ['compDelta', 'تحسن الفهم'],
                ['overallDelta', 'تحسن الأداء العام'],
                ['level', 'مستوى التحسن']
              ].map(([key, label]) => (
                <th key={key} className="px-3 py-3 text-right font-bold cursor-pointer" onClick={() => toggleSort(key as SortKey)}>{label}</th>
              ))}
              <th className="px-3 py-3 text-right font-bold">التفاصيل</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((profile) => (
              <tr key={profile.student.id} className="border-t border-slate-100">
                <td className="px-3 py-3 font-semibold text-ink">
                  <button
                    type="button"
                    className="text-primary-700 hover:underline font-bold"
                    onClick={() => onOpenDetails(profile.student.id)}
                  >
                    {profile.student.name}
                  </button>
                </td>
                <td className="px-3 py-3">{profile.student.grade_level ?? '—'}</td>
                <td className="px-3 py-3">{profile.gradedCount}</td>
                <td className="px-3 py-3">{formatScore(profile.voice.first)}</td>
                <td className="px-3 py-3">{formatScore(profile.voice.last)}</td>
                <td className="px-3 py-3">{formatPoints(profile.voice.points)}</td>
                <td className="px-3 py-3">{formatPoints(profile.comprehension.points)}</td>
                <td className="px-3 py-3">{formatPoints(profile.overall.points)}</td>
                <td className="px-3 py-3">
                  <span className="inline-flex rounded-full px-2 py-1 text-xs font-bold text-white" style={{ backgroundColor: improvementLevelColor(profile.level) }}>
                    {improvementLevelLabel(profile.level)}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <Button size="sm" variant="ghost" onClick={() => onOpenDetails(profile.student.id)}>ملف الإنجاز</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
