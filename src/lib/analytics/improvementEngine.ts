/** Keep local to avoid pulling Whisper/Arabic tokenization deps into analytics tests. */
function calculateFinalGrade(grade?: number | null, voiceGrade?: number | null): number | null {
  if (grade !== null && grade !== undefined && voiceGrade !== null && voiceGrade !== undefined) {
    return Math.round((grade + voiceGrade) / 2)
  }
  return grade ?? voiceGrade ?? null
}
import {
  AnalyticsFilters,
  CohortMetricAverages,
  DEFAULT_IMPROVEMENT_THRESHOLDS,
  GroupComparisonRow,
  ImpactAnalysisResult,
  ImpactDataset,
  ImpactKpis,
  ImpactSubmission,
  ImprovementLevel,
  ImprovementThresholds,
  MetricDelta,
  MonthlyTrendPoint,
  PerformanceBucket,
  ScoredAttempt,
  ScoreMetric,
  StudentImpactProfile,
  TransitionCell
} from './types'

export { DEFAULT_IMPROVEMENT_THRESHOLDS } from './types'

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

function parseTime(value: string | null | undefined): number | null {
  if (!value) return null
  const time = Date.parse(value)
  return Number.isFinite(time) ? time : null
}

export function resolveAttemptAt(submission: ImpactSubmission): string | null {
  return submission.graded_at || submission.submitted_at || null
}

export function sortSubmissionsChronologically(submissions: ImpactSubmission[]): ImpactSubmission[] {
  return [...submissions].sort((a, b) => {
    const aTime = parseTime(resolveAttemptAt(a)) ?? 0
    const bTime = parseTime(resolveAttemptAt(b)) ?? 0
    if (aTime !== bTime) return aTime - bTime
    return a.id.localeCompare(b.id)
  })
}

export function classifyImprovement(
  points: number | null,
  eligible: boolean,
  thresholds: ImprovementThresholds = DEFAULT_IMPROVEMENT_THRESHOLDS
): ImprovementLevel {
  if (!eligible || points === null) return 'insufficient'
  if (points >= thresholds.highMin) return 'high'
  if (points >= thresholds.moderateMin) return 'moderate'
  if (points > thresholds.limitedMin) return 'limited'
  if (points === 0) return 'stable'
  return 'decline'
}

export function computeMetricDelta(first: number | null, last: number | null, eligible: boolean): MetricDelta {
  if (!eligible || first === null || last === null) {
    return {
      first,
      last,
      points: null,
      relativePercent: null,
      computable: false,
      eligible: false
    }
  }

  const points = round1(last - first)
  const relativePercent = first === 0 ? null : round1(((last - first) / first) * 100)

  return {
    first,
    last,
    points,
    relativePercent,
    computable: true,
    eligible: true
  }
}

function toAttempt(submission: ImpactSubmission): ScoredAttempt | null {
  const at = resolveAttemptAt(submission)
  if (!at) return null

  const voice = isFiniteNumber(submission.voice_grade) ? submission.voice_grade : null
  const comprehension = isFiniteNumber(submission.grade) ? submission.grade : null
  const overall = calculateFinalGrade(comprehension, voice)

  if (voice === null && comprehension === null && overall === null) return null

  return {
    submissionId: submission.id,
    storyId: submission.story_id,
    storyTitle: submission.story_title,
    at,
    voice,
    comprehension,
    overall,
    hasAudio: Boolean(submission.has_audio)
  }
}

function metricValue(attempt: ScoredAttempt, metric: ScoreMetric): number | null {
  if (metric === 'voice') return attempt.voice
  if (metric === 'comprehension') return attempt.comprehension
  return attempt.overall
}

function performanceBand(score: number | null): string {
  if (score === null) return 'غير متوفر'
  if (score >= 90) return '90-100'
  if (score >= 80) return '80-89'
  if (score >= 70) return '70-79'
  if (score >= 60) return '60-69'
  return 'أقل من 60'
}

function inDateRange(iso: string, from: string | null, to: string | null): boolean {
  const time = parseTime(iso)
  if (time === null) return false
  if (from) {
    const fromTime = parseTime(`${from}T00:00:00.000Z`)
    if (fromTime !== null && time < fromTime) return false
  }
  if (to) {
    const toTime = parseTime(`${to}T23:59:59.999Z`)
    if (toTime !== null && time > toTime) return false
  }
  return true
}

function monthKey(iso: string): string {
  const date = new Date(iso)
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

function monthLabel(key: string): string {
  const [year, month] = key.split('-')
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1))
  return date.toLocaleDateString('ar-SA', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export function buildStudentProfiles(
  dataset: ImpactDataset,
  filters: Pick<AnalyticsFilters, 'dateFrom' | 'dateTo' | 'comparisonMode' | 'storyId' | 'assessmentType'>,
  thresholds: ImprovementThresholds = DEFAULT_IMPROVEMENT_THRESHOLDS
): StudentImpactProfile[] {
  const submissionsByStudent = new Map<string, ImpactSubmission[]>()
  for (const submission of dataset.submissions) {
    const list = submissionsByStudent.get(submission.student_id) || []
    list.push(submission)
    submissionsByStudent.set(submission.student_id, list)
  }

  return dataset.students.map((student) => {
    const raw = sortSubmissionsChronologically(submissionsByStudent.get(student.id) || [])
    let attempts = raw
      .map(toAttempt)
      .filter((item): item is ScoredAttempt => item !== null)

    if (filters.storyId !== 'all') {
      attempts = attempts.filter((attempt) => attempt.storyId === filters.storyId)
    }

    if (filters.comparisonMode === 'within_range') {
      attempts = attempts.filter((attempt) => inDateRange(attempt.at, filters.dateFrom, filters.dateTo))
    } else if (filters.dateFrom || filters.dateTo) {
      // since_start: keep history up to end date, optionally ignore early if start set for participation window display
      attempts = attempts.filter((attempt) => inDateRange(attempt.at, filters.dateFrom, filters.dateTo))
    }

    if (filters.assessmentType === 'voice') {
      attempts = attempts.filter((attempt) => attempt.voice !== null)
    } else if (filters.assessmentType === 'comprehension') {
      attempts = attempts.filter((attempt) => attempt.comprehension !== null)
    } else if (filters.assessmentType === 'overall') {
      attempts = attempts.filter((attempt) => attempt.overall !== null)
    }

    const recordingCount = raw.filter((item) => item.has_audio).length
    const gradedCount = attempts.length
    const first = attempts[0] || null
    const last = attempts.length > 0 ? attempts[attempts.length - 1] : null
    const eligible = attempts.length >= 2

    const voice = computeMetricDelta(first?.voice ?? null, last?.voice ?? null, eligible && first?.voice !== null && last?.voice !== null)
    const comprehension = computeMetricDelta(
      first?.comprehension ?? null,
      last?.comprehension ?? null,
      eligible && first?.comprehension !== null && last?.comprehension !== null
    )
    const overall = computeMetricDelta(
      first?.overall ?? null,
      last?.overall ?? null,
      eligible && first?.overall !== null && last?.overall !== null
    )

    const primary =
      filters.assessmentType === 'voice'
        ? voice
        : filters.assessmentType === 'comprehension'
          ? comprehension
          : overall.computable
            ? overall
            : voice.computable
              ? voice
              : comprehension

    const firstAt = first?.at ?? null
    const lastAt = last?.at ?? null
    let spanDays: number | null = null
    if (firstAt && lastAt) {
      const delta = (parseTime(lastAt) || 0) - (parseTime(firstAt) || 0)
      spanDays = Math.max(0, Math.round(delta / (1000 * 60 * 60 * 24)))
    }

    const sameStoryComparable =
      eligible &&
      Boolean(first?.storyId) &&
      first?.storyId === last?.storyId

    const currentOverall = last?.overall ?? null
    const mastery = currentOverall !== null && currentOverall >= thresholds.masteryMin
    const needsSupport =
      (currentOverall !== null && currentOverall <= thresholds.supportMax) ||
      (primary.points !== null && primary.points < 0)

    return {
      student,
      attempts,
      recordingCount,
      gradedCount,
      firstAt,
      lastAt,
      spanDays,
      voice,
      comprehension,
      overall,
      primaryPoints: primary.points,
      primaryRelative: primary.relativePercent,
      level: classifyImprovement(primary.points, primary.eligible, thresholds),
      currentOverall,
      mastery,
      needsSupport,
      sameStoryComparable,
      sameStoryId: sameStoryComparable ? first?.storyId ?? null : null,
      firstSubmissionId: first?.submissionId ?? null,
      lastSubmissionId: last?.submissionId ?? null,
      firstHasAudio: Boolean(first?.hasAudio),
      lastHasAudio: Boolean(last?.hasAudio)
    }
  })
}

function cohortAverages(profiles: StudentImpactProfile[]): CohortMetricAverages {
  const eligible = profiles.filter((profile) => profile.level !== 'insufficient')
  const relativeValues = eligible
    .map((profile) => profile.primaryRelative)
    .filter((value): value is number => value !== null)

  const improved = eligible.filter((profile) => (profile.primaryPoints ?? 0) > 0)
  const mastery = profiles.filter((profile) => profile.mastery)

  return {
    firstVoice: average(eligible.map((p) => p.voice.first).filter(isFiniteNumber)),
    lastVoice: average(eligible.map((p) => p.voice.last).filter(isFiniteNumber)),
    firstComprehension: average(eligible.map((p) => p.comprehension.first).filter(isFiniteNumber)),
    lastComprehension: average(eligible.map((p) => p.comprehension.last).filter(isFiniteNumber)),
    firstOverall: average(eligible.map((p) => p.overall.first).filter(isFiniteNumber)),
    lastOverall: average(eligible.map((p) => p.overall.last).filter(isFiniteNumber)),
    avgPoints: average(eligible.map((p) => p.primaryPoints).filter(isFiniteNumber)),
    avgRelative: average(relativeValues),
    improvedShare: eligible.length === 0 ? null : round1((improved.length / eligible.length) * 100),
    masteryShare: profiles.length === 0 ? null : round1((mastery.length / profiles.length) * 100),
    eligibleCount: eligible.length,
    relativeComputableCount: relativeValues.length
  }
}

function buildMonthlyTrend(profiles: StudentImpactProfile[]): MonthlyTrendPoint[] {
  const buckets = new Map<string, { voice: number[]; comprehension: number[]; overall: number[]; submissionIds: Set<string>; students: Set<string> }>()

  for (const profile of profiles) {
    for (const attempt of profile.attempts) {
      const key = monthKey(attempt.at)
      const bucket = buckets.get(key) || {
        voice: [],
        comprehension: [],
        overall: [],
        submissionIds: new Set<string>(),
        students: new Set<string>()
      }
      if (attempt.voice !== null) bucket.voice.push(attempt.voice)
      if (attempt.comprehension !== null) bucket.comprehension.push(attempt.comprehension)
      if (attempt.overall !== null) bucket.overall.push(attempt.overall)
      bucket.submissionIds.add(attempt.submissionId)
      bucket.students.add(profile.student.id)
      buckets.set(key, bucket)
    }
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, bucket]) => ({
      monthKey: key,
      label: monthLabel(key),
      voiceAvg: average(bucket.voice),
      comprehensionAvg: average(bucket.comprehension),
      overallAvg: average(bucket.overall),
      submissions: bucket.submissionIds.size,
      students: bucket.students.size
    }))
}

function buildSkillSeries(profiles: StudentImpactProfile[]) {
  const maxLen = profiles.reduce((max, profile) => Math.max(max, profile.attempts.length), 0)
  const series: ImpactAnalysisResult['skillSeries'] = []

  for (let index = 0; index < maxLen; index += 1) {
    const voice: number[] = []
    const comprehension: number[] = []
    const overall: number[] = []
    let students = 0

    for (const profile of profiles) {
      const attempt = profile.attempts[index]
      if (!attempt) continue
      students += 1
      if (attempt.voice !== null) voice.push(attempt.voice)
      if (attempt.comprehension !== null) comprehension.push(attempt.comprehension)
      if (attempt.overall !== null) overall.push(attempt.overall)
    }

    if (students === 0) continue
    series.push({
      index: index + 1,
      label: `التقييم ${index + 1}`,
      voice: average(voice),
      comprehension: average(comprehension),
      overall: average(overall),
      students
    })
  }

  return series
}

function buildGroupComparisons(profiles: StudentImpactProfile[]): GroupComparisonRow[] {
  const groups = new Map<string, StudentImpactProfile[]>()
  for (const profile of profiles) {
    const grade = profile.student.grade_level ?? '—'
    const classroom = profile.student.classroom_name || 'بدون فصل'
    const key = `${grade}::${profile.student.classroom_id || classroom}`
    const list = groups.get(key) || []
    list.push(profile)
    groups.set(key, list)
  }

  return [...groups.entries()].map(([key, list]) => {
    const eligible = list.filter((profile) => profile.level !== 'insufficient')
    const averages = cohortAverages(list)
    const sample = list[0]
    return {
      key,
      label: `الصف ${sample.student.grade_level ?? '—'} — ${sample.student.classroom_name || 'بدون فصل'}`,
      gradeLevel: sample.student.grade_level,
      classroomName: sample.student.classroom_name,
      studentCount: list.length,
      eligibleCount: eligible.length,
      firstOverall: averages.firstOverall,
      lastOverall: averages.lastOverall,
      avgPoints: averages.avgPoints,
      avgRelative: averages.avgRelative
    }
  }).sort((a, b) => a.label.localeCompare(b.label, 'ar'))
}

function buildTransitions(profiles: StudentImpactProfile[]): TransitionCell[] {
  const map = new Map<string, number>()
  for (const profile of profiles) {
    if (profile.level === 'insufficient' || profile.overall.first === null || profile.overall.last === null) continue
    const from = performanceBand(profile.overall.first)
    const to = performanceBand(profile.overall.last)
    const key = `${from}=>${to}`
    map.set(key, (map.get(key) || 0) + 1)
  }
  return [...map.entries()].map(([key, count]) => {
    const [from, to] = key.split('=>')
    return { from, to, count }
  })
}

function buildPerformanceDistribution(profiles: StudentImpactProfile[]): PerformanceBucket[] {
  const bands = ['90-100', '80-89', '70-79', '60-69', 'أقل من 60']
  const counts = new Map(bands.map((band) => [band, 0]))
  for (const profile of profiles) {
    const band = performanceBand(profile.currentOverall)
    if (band === 'غير متوفر') continue
    counts.set(band, (counts.get(band) || 0) + 1)
  }
  return bands.map((range) => ({ range, count: counts.get(range) || 0 }))
}

export function filterProfiles(
  profiles: StudentImpactProfile[],
  filters: AnalyticsFilters
): StudentImpactProfile[] {
  const search = filters.search.trim()
  return profiles.filter((profile) => {
    if (filters.gradeLevel !== 'all' && profile.student.grade_level !== filters.gradeLevel) return false
    if (filters.classroomId !== 'all' && profile.student.classroom_id !== filters.classroomId) return false
    if (filters.teacherId !== 'all' && profile.student.teacher_id !== filters.teacherId) return false
    if (filters.studentId !== 'all' && profile.student.id !== filters.studentId) return false
    if (filters.improvementLevel !== 'all' && profile.level !== filters.improvementLevel) return false
    if (search && !profile.student.name.includes(search)) return false
    return true
  })
}

export function analyzeImpact(
  dataset: ImpactDataset,
  filters: AnalyticsFilters,
  thresholds: ImprovementThresholds = DEFAULT_IMPROVEMENT_THRESHOLDS
): ImpactAnalysisResult {
  const profiles = buildStudentProfiles(dataset, filters, thresholds)
  const filteredProfiles = filterProfiles(profiles, filters)

  const participating = filteredProfiles.filter((profile) => profile.gradedCount > 0 || profile.recordingCount > 0)
  const audioRecordings = filteredProfiles.reduce((sum, profile) => sum + profile.recordingCount, 0)
  const gradedRecordings = filteredProfiles.reduce((sum, profile) => sum + profile.gradedCount, 0)
  const eligible = filteredProfiles.filter((profile) => profile.level !== 'insufficient')
  const averages = cohortAverages(filteredProfiles)

  const kpis: ImpactKpis = {
    registeredStudents: filteredProfiles.filter((profile) => profile.student.is_registered).length,
    participatingStudents: participating.length,
    audioRecordings,
    gradedRecordings,
    eligibleForImprovement: eligible.length,
    needsSupportCount: filteredProfiles.filter((profile) => profile.needsSupport).length,
    masteryCount: filteredProfiles.filter((profile) => profile.mastery).length,
    averages
  }

  const levelOrder: ImprovementLevel[] = ['high', 'moderate', 'limited', 'stable', 'decline', 'insufficient']
  const levelDistribution = levelOrder.map((level) => ({
    level,
    count: filteredProfiles.filter((profile) => profile.level === level).length
  }))

  return {
    profiles,
    filteredProfiles,
    kpis,
    monthlyTrend: buildMonthlyTrend(filteredProfiles),
    levelDistribution,
    groupComparisons: buildGroupComparisons(filteredProfiles),
    recordingsVsImprovement: filteredProfiles
      .filter((profile) => profile.level !== 'insufficient')
      .map((profile) => ({
        studentId: profile.student.id,
        name: profile.student.name,
        recordings: profile.gradedCount,
        points: profile.primaryPoints
      })),
    currentPerformanceDistribution: buildPerformanceDistribution(filteredProfiles),
    transitions: buildTransitions(filteredProfiles),
    skillSeries: buildSkillSeries(filteredProfiles)
  }
}

export function improvementLevelLabel(level: ImprovementLevel): string {
  switch (level) {
    case 'high':
      return 'تحسن مرتفع'
    case 'moderate':
      return 'تحسن متوسط'
    case 'limited':
      return 'تحسن محدود'
    case 'stable':
      return 'ثبات المستوى'
    case 'decline':
      return 'تراجع المستوى'
    default:
      return 'بيانات غير كافية'
  }
}

export function improvementLevelColor(level: ImprovementLevel): string {
  switch (level) {
    case 'high':
      return '#166534'
    case 'moderate':
      return '#16a34a'
    case 'limited':
      return '#ca8a04'
    case 'stable':
      return '#64748b'
    case 'decline':
      return '#dc2626'
    default:
      return '#cbd5e1'
  }
}

export function formatScore(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return String(value)
}

export function formatPoints(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  const sign = value > 0 ? '+' : ''
  // LTR isolate keeps minus/plus signs readable inside RTL layouts.
  return `\u200E${sign}${value}`
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'غير قابل للاحتساب'
  const sign = value > 0 ? '+' : ''
  return `\u200E${sign}${value}%`
}

export function createEmptyFilters(): AnalyticsFilters {
  return {
    gradeLevel: 'all',
    classroomId: 'all',
    teacherId: 'all',
    studentId: 'all',
    storyId: 'all',
    dateFrom: null,
    dateTo: null,
    assessmentType: 'overall',
    improvementLevel: 'all',
    comparisonMode: 'since_start',
    search: ''
  }
}

export const EMPTY_FILTERS = createEmptyFilters()
