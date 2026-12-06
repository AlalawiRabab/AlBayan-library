'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import AnimatedBackground from '@/components/AnimatedBackground'
import Button from '@/components/Button'
import LoadingState from '@/components/LoadingState'
import AnalyticsFiltersBar from '@/components/analytics/AnalyticsFiltersBar'
import ImpactCharts from '@/components/analytics/ImpactCharts'
import ImpactReportView from '@/components/analytics/ImpactReportView'
import KpiGrid from '@/components/analytics/KpiGrid'
import StudentPortfolio from '@/components/analytics/StudentPortfolio'
import StudentPortfolioPrintReport from '@/components/analytics/StudentPortfolioPrintReport'
import StudentsTrackingTable from '@/components/analytics/StudentsTrackingTable'
import {
  analyzeImpact,
  createEmptyFilters,
  DEFAULT_IMPROVEMENT_THRESHOLDS
} from '@/lib/analytics/improvementEngine'
import { normalizeImpactDataset } from '@/lib/analytics/normalizeDataset'
import { prepareAndPrint } from '@/lib/analytics/printExport'
import type { AnalyticsFilters, ImpactDataset, ImprovementThresholds } from '@/lib/analytics/types'
import { analyticsService } from '@/lib/supabase'
import { ArrowRight, BarChart3, FileText, Printer, RefreshCw, Users } from 'lucide-react'
import toast, { Toaster } from 'react-hot-toast'

type TabKey = 'overview' | 'impact' | 'skills' | 'students' | 'reports'

type Props = {
  role: 'teacher' | 'admin'
  accessCode: string
  title: string
  subtitle: string
}

export default function ImpactDashboard({ role, accessCode, title, subtitle }: Props) {
  const router = useRouter()
  const [dataset, setDataset] = useState<ImpactDataset | null>(null)
  const [filters, setFilters] = useState<AnalyticsFilters>(() => createEmptyFilters())
  const [thresholds, setThresholds] = useState<ImprovementThresholds>(DEFAULT_IMPROVEMENT_THRESHOLDS)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<TabKey>('overview')
  const [focusedStudentId, setFocusedStudentId] = useState<string | null>(null)
  const [tableSearch, setTableSearch] = useState('')

  const load = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const raw = role === 'teacher'
        ? await analyticsService.getTeacherImpactDataset(accessCode)
        : await analyticsService.getAdminImpactDataset(accessCode)
      setDataset(normalizeImpactDataset(raw, role))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل تحميل بيانات التحليلات'
      setError(message.includes('Could not find the function') || message.includes('404')
        ? 'يلزم تطبيق ترحيل SQL الخاص ببيانات قياس الأثر قبل عرض هذه اللوحة.'
        : message)
      setDataset(null)
      toast.error('تعذر تحميل بيانات التحليلات')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    // Clear in-memory analytics cache when auth scope changes.
    setDataset(null)
    setFocusedStudentId(null)
    setTableSearch('')
    setFilters(createEmptyFilters())
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessCode, role])

  const analysis = useMemo(() => {
    if (!dataset) return null
    return analyzeImpact(dataset, filters, thresholds)
  }, [dataset, filters, thresholds])

  const openReportPrint = () => {
    prepareAndPrint()
  }

  if (isLoading) {
    return (
      <AnimatedBackground>
        <div className="min-h-screen" dir="rtl"><LoadingState label="جاري تحميل تحليلات الأثر..." /></div>
      </AnimatedBackground>
    )
  }

  if (error || !dataset || !analysis) {
    return (
      <AnimatedBackground>
        <div className="page-container min-h-screen flex items-center justify-center" dir="rtl">
          <div className="text-center max-w-lg">
            <BarChart3 className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-ink mb-2">لا توجد بيانات كافية</h2>
            <p className="text-slate-600 mb-4">{error || 'لا توجد بيانات تحليلية متاحة'}</p>
            <div className="flex gap-2 justify-center">
              <Button onClick={() => void load()} icon={<RefreshCw className="w-4 h-4" />}>إعادة المحاولة</Button>
              <Button variant="ghost" onClick={() => router.back()} icon={<ArrowRight className="w-4 h-4" />}>العودة</Button>
            </div>
          </div>
        </div>
      </AnimatedBackground>
    )
  }

  const tabs: Array<{ id: TabKey; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'نظرة عامة', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'impact', label: 'قياس الأثر', icon: <FileText className="w-4 h-4" /> },
    { id: 'skills', label: 'تطور المهارات القرائية', icon: <Users className="w-4 h-4" /> },
    { id: 'students', label: 'متابعة الطالبات', icon: <Users className="w-4 h-4" /> },
    { id: 'reports', label: 'التقارير', icon: <Printer className="w-4 h-4" /> }
  ]

  // Authorize individual portfolio only from the already-scoped dataset (no URL IDOR).
  const authorizedProfile = focusedStudentId
    ? analysis.profiles.find((profile) => profile.student.id === focusedStudentId) || null
    : null

  const openStudentPortfolio = (studentId: string) => {
    const allowed = analysis.profiles.some((profile) => profile.student.id === studentId)
    if (!allowed) {
      toast.error('غير مصرح بعرض ملف هذه الطالبة')
      return
    }
    setFocusedStudentId(studentId)
    setTab('students')
  }

  return (
    <AnimatedBackground>
      <Toaster position="top-center" />
      <div className="page-container min-h-screen no-print" dir="rtl">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl md:text-4xl font-black text-ink flex items-center gap-3">
                <BarChart3 className="w-9 h-9 text-secondary-700" />
                {title}
              </h1>
              <p className="text-slate-600 mt-1">{subtitle}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => void load()} icon={<RefreshCw className="w-4 h-4" />}>تحديث</Button>
              <Button variant="ghost" onClick={() => router.back()} icon={<ArrowRight className="w-4 h-4" />}>العودة</Button>
            </div>
          </div>

          {authorizedProfile ? (
            <StudentPortfolio
              profile={authorizedProfile}
              peers={analysis.profiles}
              accessCode={accessCode}
              role={role}
              thresholds={thresholds}
              onBack={() => setFocusedStudentId(null)}
            />
          ) : (
            <>
              <AnalyticsFiltersBar
                dataset={dataset}
                filters={filters}
                onChange={setFilters}
                showTeacherFilter={role === 'admin'}
              />

              <div className="rounded-2xl border border-slate-200 bg-white p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="text-sm font-semibold text-slate-600">
                  حد التحسن المرتفع (≥)
                  <input type="number" className="mt-1 w-full rounded-xl border px-3 py-2" value={thresholds.highMin} onChange={(e) => setThresholds((prev) => ({ ...prev, highMin: Number(e.target.value) || 0 }))} />
                </label>
                <label className="text-sm font-semibold text-slate-600">
                  حد الإتقان (≥)
                  <input type="number" className="mt-1 w-full rounded-xl border px-3 py-2" value={thresholds.masteryMin} onChange={(e) => setThresholds((prev) => ({ ...prev, masteryMin: Number(e.target.value) || 0 }))} />
                </label>
                <label className="text-sm font-semibold text-slate-600">
                  حد الحاجة للدعم (≤)
                  <input type="number" className="mt-1 w-full rounded-xl border px-3 py-2" value={thresholds.supportMax} onChange={(e) => setThresholds((prev) => ({ ...prev, supportMax: Number(e.target.value) || 0 }))} />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                {tabs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold border ${tab === item.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'}`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>

              {tab === 'overview' ? (
                <div className="space-y-4">
                  <KpiGrid kpis={analysis.kpis} />
                  {analysis.kpis.participatingStudents === 0 ? (
                    <p className="text-center text-slate-500 py-8">لا توجد بيانات كافية</p>
                  ) : (
                    <ImpactCharts analysis={analysis} />
                  )}
                </div>
              ) : null}

              {tab === 'impact' ? (
                <div className="space-y-4">
                  <KpiGrid kpis={analysis.kpis} />
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {analysis.groupComparisons.length === 0 ? (
                      <p className="text-slate-500">لا توجد بيانات كافية للمقارنة الجماعية.</p>
                    ) : analysis.groupComparisons.map((group) => (
                      <div key={group.key} className="rounded-2xl border bg-white p-4">
                        <h3 className="font-bold text-ink mb-2">{group.label}</h3>
                        <p className="text-sm text-slate-600">المؤهلات: {group.eligibleCount} / المشاركات: {group.studentCount}</p>
                        <p className="text-sm">الأداء: {group.firstOverall ?? '—'} → {group.lastOverall ?? '—'}</p>
                        <p className="text-sm">متوسط التحسن: {group.avgPoints ?? '—'} نقطة</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {tab === 'skills' ? (
                <div className="space-y-4">
                  <ImpactCharts analysis={analysis} />
                </div>
              ) : null}

              {tab === 'students' ? (
                <div className="space-y-6">
                  <StudentsTrackingTable
                    profiles={analysis.filteredProfiles}
                    nameSearch={tableSearch}
                    onNameSearchChange={setTableSearch}
                    onOpenDetails={openStudentPortfolio}
                  />
                </div>
              ) : null}

              {tab === 'reports' ? (
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button onClick={openReportPrint} icon={<Printer className="w-4 h-4" />}>
                      تصدير تقرير PDF عبر الطباعة
                    </Button>
                  </div>
                  <ImpactReportView
                    analysis={analysis}
                    filters={filters}
                    dataset={dataset}
                    scopeLabel={role === 'admin' ? 'نطاق الإدارة العامة' : 'نطاق المعلمة'}
                  />
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>

      <div id="analytics-print-root" className="print-only-root print-only p-4" aria-hidden="true">
        {authorizedProfile ? (
          <StudentPortfolioPrintReport
            profile={authorizedProfile}
            peers={analysis.profiles}
            thresholds={thresholds}
          />
        ) : (
          <ImpactReportView
            analysis={analysis}
            filters={filters}
            dataset={dataset}
            forPrint
            scopeLabel={role === 'admin' ? 'نطاق الإدارة العامة' : 'نطاق المعلمة'}
          />
        )}
      </div>
    </AnimatedBackground>
  )
}
