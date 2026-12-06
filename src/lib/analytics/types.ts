export type ScoreMetric = 'voice' | 'comprehension' | 'overall'

export type ImprovementLevel =
  | 'high'
  | 'moderate'
  | 'limited'
  | 'stable'
  | 'decline'
  | 'insufficient'

export type AssessmentTypeFilter = 'all' | 'voice' | 'comprehension' | 'overall'
export type ComparisonMode = 'since_start' | 'within_range'

export type ImprovementThresholds = {
  highMin: number
  moderateMin: number
  limitedMin: number
  masteryMin: number
  supportMax: number
}

export const DEFAULT_IMPROVEMENT_THRESHOLDS: ImprovementThresholds = {
  highMin: 20,
  moderateMin: 10,
  limitedMin: 0,
  masteryMin: 85,
  supportMax: 60
}

export type ImpactStudent = {
  id: string
  name: string
  is_registered: boolean
  classroom_id: string | null
  classroom_name: string | null
  grade_level: number | null
  teacher_id: string | null
  teacher_name: string | null
}

export type ImpactSubmission = {
  id: string
  student_id: string
  story_id: string | null
  story_title: string | null
  form_id: string | null
  grade: number | null
  voice_grade: number | null
  submitted_at: string | null
  graded_at: string | null
  status: string | null
  has_audio: boolean
}

export type ImpactStory = {
  id: string
  title: string
  grade_level: number | null
}

export type ImpactClassroom = {
  id: string
  name: string
  grade: number | null
  teacher_id: string | null
  teacher_name: string | null
}

export type ImpactTeacher = {
  id: string
  name: string
  assigned_grade: number | null
}

export type ImpactDataset = {
  generated_at: string
  scope: 'teacher' | 'admin'
  students: ImpactStudent[]
  submissions: ImpactSubmission[]
  stories: ImpactStory[]
  classrooms: ImpactClassroom[]
  teachers: ImpactTeacher[]
}

export type AnalyticsFilters = {
  gradeLevel: number | 'all'
  classroomId: string | 'all'
  teacherId: string | 'all'
  studentId: string | 'all'
  storyId: string | 'all'
  dateFrom: string | null
  dateTo: string | null
  assessmentType: AssessmentTypeFilter
  improvementLevel: ImprovementLevel | 'all'
  comparisonMode: ComparisonMode
  search: string
}

export type MetricDelta = {
  first: number | null
  last: number | null
  points: number | null
  relativePercent: number | null
  computable: boolean
  eligible: boolean
}

export type ScoredAttempt = {
  submissionId: string
  storyId: string | null
  storyTitle: string | null
  at: string
  voice: number | null
  comprehension: number | null
  overall: number | null
  hasAudio: boolean
}

export type StudentImpactProfile = {
  student: ImpactStudent
  attempts: ScoredAttempt[]
  recordingCount: number
  gradedCount: number
  firstAt: string | null
  lastAt: string | null
  spanDays: number | null
  voice: MetricDelta
  comprehension: MetricDelta
  overall: MetricDelta
  primaryPoints: number | null
  primaryRelative: number | null
  level: ImprovementLevel
  currentOverall: number | null
  mastery: boolean
  needsSupport: boolean
  sameStoryComparable: boolean
  sameStoryId: string | null
  firstSubmissionId: string | null
  lastSubmissionId: string | null
  firstHasAudio: boolean
  lastHasAudio: boolean
}

export type MonthlyTrendPoint = {
  monthKey: string
  label: string
  voiceAvg: number | null
  comprehensionAvg: number | null
  overallAvg: number | null
  submissions: number
  students: number
}

export type CohortMetricAverages = {
  firstVoice: number | null
  lastVoice: number | null
  firstComprehension: number | null
  lastComprehension: number | null
  firstOverall: number | null
  lastOverall: number | null
  avgPoints: number | null
  avgRelative: number | null
  improvedShare: number | null
  masteryShare: number | null
  eligibleCount: number
  relativeComputableCount: number
}

export type ImpactKpis = {
  registeredStudents: number
  participatingStudents: number
  audioRecordings: number
  gradedRecordings: number
  eligibleForImprovement: number
  needsSupportCount: number
  masteryCount: number
  averages: CohortMetricAverages
}

export type GroupComparisonRow = {
  key: string
  label: string
  gradeLevel: number | null
  classroomName: string | null
  studentCount: number
  eligibleCount: number
  firstOverall: number | null
  lastOverall: number | null
  avgPoints: number | null
  avgRelative: number | null
}

export type LevelDistribution = {
  level: ImprovementLevel
  count: number
}

export type PerformanceBucket = {
  range: string
  count: number
}

export type TransitionCell = {
  from: string
  to: string
  count: number
}

export type ImpactAnalysisResult = {
  profiles: StudentImpactProfile[]
  filteredProfiles: StudentImpactProfile[]
  kpis: ImpactKpis
  monthlyTrend: MonthlyTrendPoint[]
  levelDistribution: LevelDistribution[]
  groupComparisons: GroupComparisonRow[]
  recordingsVsImprovement: Array<{ studentId: string; name: string; recordings: number; points: number | null }>
  currentPerformanceDistribution: PerformanceBucket[]
  transitions: TransitionCell[]
  skillSeries: Array<{
    index: number
    label: string
    voice: number | null
    comprehension: number | null
    overall: number | null
    students: number
  }>
}
