import {
  formatPercent,
  formatPoints,
  formatScore,
  improvementLevelLabel
} from './improvementEngine'
import type {
  ImprovementThresholds,
  ScoredAttempt,
  StudentImpactProfile
} from './types'
import { DEFAULT_IMPROVEMENT_THRESHOLDS } from './types'

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function average(values: number[]): number | null {
  if (values.length === 0) return null
  return round1(values.reduce((sum, value) => sum + value, 0) / values.length)
}

export type PortfolioEvidence = {
  kind: 'first' | 'last' | 'best'
  label: string
  attempt: ScoredAttempt | null
}

export type PortfolioTimelineRow = {
  attempt: ScoredAttempt
  index: number
  deltaOverall: number | null
  isBestOverall: boolean
  trend: 'up' | 'down' | 'flat' | 'none'
}

export type StudentPortfolioMetrics = {
  storiesRead: number
  averageOverall: number | null
  averageVoice: number | null
  averageComprehension: number | null
  highestOverall: number | null
  highestVoice: number | null
  masteryGap: number | null
  classroomAverageOverall: number | null
  classroomPeerCount: number
  evidence: PortfolioEvidence[]
  timeline: PortfolioTimelineRow[]
  participationByMonth: Array<{ monthKey: string; label: string; attempts: number; stories: number }>
  recommendations: string[]
  achievements: string[]
}

function monthKey(iso: string): string {
  const date = new Date(iso)
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function monthLabel(key: string): string {
  const [year, month] = key.split('-')
  return new Date(Date.UTC(Number(year), Number(month) - 1, 1)).toLocaleDateString('ar-SA', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  })
}

export function findBestVoiceAttempt(attempts: ScoredAttempt[]): ScoredAttempt | null {
  let best: ScoredAttempt | null = null
  for (const attempt of attempts) {
    if (attempt.voice === null) continue
    if (!best || (best.voice ?? -1) < attempt.voice) best = attempt
  }
  return best
}

export function buildPortfolioTimeline(profile: StudentImpactProfile): PortfolioTimelineRow[] {
  const overallValues = profile.attempts
    .map((attempt) => attempt.overall)
    .filter(isFiniteNumber)
  const bestOverall = overallValues.length ? Math.max(...overallValues) : null

  return profile.attempts.map((attempt, index) => {
    const previous = index > 0 ? profile.attempts[index - 1] : null
    const delta =
      attempt.overall !== null && previous?.overall !== null && previous
        ? round1(attempt.overall - previous.overall)
        : null
    let trend: PortfolioTimelineRow['trend'] = 'none'
    if (delta !== null) {
      if (delta > 0) trend = 'up'
      else if (delta < 0) trend = 'down'
      else trend = 'flat'
    }
    return {
      attempt,
      index,
      deltaOverall: delta,
      isBestOverall: bestOverall !== null && attempt.overall === bestOverall,
      trend
    }
  })
}

export function buildEducationalRecommendations(
  profile: StudentImpactProfile,
  thresholds: ImprovementThresholds = DEFAULT_IMPROVEMENT_THRESHOLDS
): string[] {
  const tips: string[] = []

  if (profile.gradedCount <= 1) {
    tips.push('تحتاج إلى انتظام أكبر في المشاركة لإتاحة قياس التحسن عبر أكثر من تقييم.')
  }

  if (profile.voice.points !== null && profile.voice.points >= thresholds.moderateMin) {
    tips.push('تحسن ملحوظ في دقة القراءة الصوتية.')
  } else if (profile.voice.points !== null && profile.voice.points < 0) {
    tips.push('تحتاج الطالبة إلى مزيد من التدريب على القراءة.')
  }

  if (profile.comprehension.points !== null && profile.comprehension.points >= thresholds.moderateMin) {
    tips.push('تقدّم واضح في الفهم القرائي.')
  } else if (profile.comprehension.points !== null && profile.comprehension.points < 0) {
    tips.push('تحتاج الطالبة إلى دعم في الفهم القرائي.')
  }

  if (profile.mastery) {
    tips.push('وصلت الطالبة إلى مستوى الإتقان.')
  } else if (profile.currentOverall !== null && profile.currentOverall <= thresholds.supportMax) {
    tips.push('تحتاج الطالبة إلى دعم إضافي للوصول إلى المستوى المستهدف.')
  }

  if (profile.gradedCount >= 4 && (profile.primaryPoints ?? 0) >= 0) {
    tips.push('استمرارية متميزة في الأداء القرائي.')
  }

  if (profile.level === 'stable' && profile.gradedCount >= 2) {
    tips.push('ثبات في المستوى الحالي؛ يُستحسن تنويع القصص لرفع الأداء.')
  }

  return [...new Set(tips)]
}

export function buildAchievements(profile: StudentImpactProfile, metrics: Pick<StudentPortfolioMetrics, 'highestOverall' | 'storiesRead'>): string[] {
  const items: string[] = []
  if (profile.mastery) items.push('بلوغ مستوى الإتقان الحالي.')
  if ((profile.primaryPoints ?? 0) >= 20) items.push(`تحسن مرتفع بمقدار ${formatPoints(profile.primaryPoints)} نقطة.`)
  if (metrics.highestOverall !== null) items.push(`أعلى تقييم عام مسجّل: ${formatScore(metrics.highestOverall)}.`)
  if (metrics.storiesRead > 0) items.push(`المشاركة في ${metrics.storiesRead} قصة مقيّمة.`)
  if (profile.sameStoryComparable) items.push('توفر مقارنة داخل القصة نفسها عبر تسجيلات متكررة.')
  return items
}

export function computeClassroomAverageOverall(
  profile: StudentImpactProfile,
  peers: StudentImpactProfile[]
): { average: number | null; peerCount: number } {
  const classroomId = profile.student.classroom_id
  const sameClassroom = peers.filter((peer) => {
    if (peer.currentOverall === null) return false
    if (classroomId) return peer.student.classroom_id === classroomId
    return peer.student.grade_level === profile.student.grade_level
  })
  return {
    average: average(sameClassroom.map((peer) => peer.currentOverall!).filter(isFiniteNumber)),
    peerCount: sameClassroom.length
  }
}

export function buildStudentPortfolioMetrics(
  profile: StudentImpactProfile,
  peers: StudentImpactProfile[],
  thresholds: ImprovementThresholds = DEFAULT_IMPROVEMENT_THRESHOLDS
): StudentPortfolioMetrics {
  const stories = new Set(profile.attempts.map((attempt) => attempt.storyId).filter(Boolean))
  const overallScores = profile.attempts.map((a) => a.overall).filter(isFiniteNumber)
  const voiceScores = profile.attempts.map((a) => a.voice).filter(isFiniteNumber)
  const comprehensionScores = profile.attempts.map((a) => a.comprehension).filter(isFiniteNumber)

  const first = profile.attempts[0] || null
  const last = profile.attempts.length ? profile.attempts[profile.attempts.length - 1] : null
  const bestVoice = findBestVoiceAttempt(profile.attempts)

  const classroom = computeClassroomAverageOverall(profile, peers)
  const highestOverall = overallScores.length ? Math.max(...overallScores) : null
  const highestVoice = voiceScores.length ? Math.max(...voiceScores) : null
  const masteryGap =
    profile.currentOverall === null
      ? null
      : round1(Math.max(0, thresholds.masteryMin - profile.currentOverall))

  const monthMap = new Map<string, { attempts: number; stories: Set<string> }>()
  for (const attempt of profile.attempts) {
    const key = monthKey(attempt.at)
    const bucket = monthMap.get(key) || { attempts: 0, stories: new Set<string>() }
    bucket.attempts += 1
    if (attempt.storyId) bucket.stories.add(attempt.storyId)
    monthMap.set(key, bucket)
  }

  const metricsBase = {
    storiesRead: stories.size,
    averageOverall: average(overallScores),
    averageVoice: average(voiceScores),
    averageComprehension: average(comprehensionScores),
    highestOverall,
    highestVoice,
    masteryGap,
    classroomAverageOverall: classroom.average,
    classroomPeerCount: classroom.peerCount,
    evidence: [
      { kind: 'first' as const, label: 'أول تسجيل مقيّم', attempt: first?.hasAudio ? first : first },
      { kind: 'last' as const, label: 'آخر تسجيل مقيّم', attempt: last?.hasAudio ? last : last },
      { kind: 'best' as const, label: 'أفضل تسجيل صوتي مقيّم', attempt: bestVoice }
    ].map((item) => ({
      ...item,
      attempt: item.kind === 'best' ? bestVoice : item.attempt && item.attempt.hasAudio ? item.attempt : item.attempt
    })),
    timeline: buildPortfolioTimeline(profile),
    participationByMonth: [...monthMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, bucket]) => ({
        monthKey: key,
        label: monthLabel(key),
        attempts: bucket.attempts,
        stories: bucket.stories.size
      })),
    recommendations: [] as string[],
    achievements: [] as string[]
  }

  // Prefer audio-bearing attempts for first/last evidence when available.
  const firstAudio = profile.attempts.find((attempt) => attempt.hasAudio) || null
  const lastAudio = [...profile.attempts].reverse().find((attempt) => attempt.hasAudio) || null
  metricsBase.evidence = [
    { kind: 'first', label: 'أول تسجيل صوتي مقيّم', attempt: firstAudio },
    { kind: 'last', label: 'آخر تسجيل صوتي مقيّم', attempt: lastAudio },
    { kind: 'best', label: 'أفضل تسجيل صوتي مقيّم', attempt: bestVoice && bestVoice.hasAudio ? bestVoice : bestVoice }
  ]

  metricsBase.recommendations = buildEducationalRecommendations(profile, thresholds)
  metricsBase.achievements = buildAchievements(profile, metricsBase)

  return metricsBase
}

export function portfolioSummaryLines(profile: StudentImpactProfile, metrics: StudentPortfolioMetrics): string[] {
  return [
    `الطالبة: ${profile.student.name}`,
    `الصف/الفصل: ${profile.student.grade_level ?? '—'} / ${profile.student.classroom_name || '—'}`,
    `أول→آخر (عام): ${formatScore(profile.overall.first)} → ${formatScore(profile.overall.last)}`,
    `مقدار التحسن: ${formatPoints(profile.overall.points)} | النسبي: ${formatPercent(profile.overall.relativePercent)}`,
    `مستوى التحسن: ${improvementLevelLabel(profile.level)}`,
    `فجوة الإتقان: ${metrics.masteryGap === null ? '—' : metrics.masteryGap}`
  ]
}
