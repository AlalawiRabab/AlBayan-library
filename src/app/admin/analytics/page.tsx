'use client'

import React, { useEffect } from 'react'

export const dynamic = 'force-dynamic'

import { useRouter } from 'next/navigation'
import ImpactDashboard from '@/components/analytics/ImpactDashboard'
import LoadingState from '@/components/LoadingState'
import AnimatedBackground from '@/components/AnimatedBackground'
import { useAppStore } from '@/lib/store'

export default function AdminAnalyticsPage() {
  const router = useRouter()
  const { user, userRole, hydrated } = useAppStore()

  useEffect(() => {
    if (!hydrated) return
    if (userRole !== 'admin') router.replace('/')
  }, [hydrated, router, userRole])

  if (!hydrated || userRole !== 'admin') {
    return (
      <AnimatedBackground>
        <div className="min-h-screen" dir="rtl"><LoadingState label="جاري التحميل..." /></div>
      </AnimatedBackground>
    )
  }

  if (!user || !('access_code' in user) || typeof user.access_code !== 'string') {
    return (
      <AnimatedBackground>
        <div className="min-h-screen flex items-center justify-center" dir="rtl">
          <p className="text-slate-600">لا توجد بيانات كافية لجلسة الإدارة.</p>
        </div>
      </AnimatedBackground>
    )
  }

  return (
    <ImpactDashboard
      role="admin"
      accessCode={user.access_code}
      title="تحليلات النظام وقياس أثر مكتبة البيان"
      subtitle="لوحة إدارة تعتمد على البيانات الفعلية فقط مع عزل الصلاحيات"
    />
  )
}
