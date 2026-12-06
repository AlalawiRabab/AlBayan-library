import assert from 'node:assert/strict'
import {
  analyzeImpact,
  classifyImprovement,
  computeMetricDelta,
  createEmptyFilters,
  sortSubmissionsChronologically
} from '../src/lib/analytics/improvementEngine'
import { buildStudentPortfolioMetrics } from '../src/lib/analytics/portfolio'
import type { ImpactDataset } from '../src/lib/analytics/types'

const dataset: ImpactDataset = {
  generated_at: new Date().toISOString(),
  scope: 'teacher',
  teachers: [],
  classrooms: [
    { id: 'c1', name: 'فصل أ', grade: 4, teacher_id: 't1', teacher_name: 'معلمة' }
  ],
  stories: [
    { id: 's1', title: 'قصة 1', grade_level: 4 },
    { id: 's2', title: 'قصة 2', grade_level: 4 }
  ],
  students: [
    {
      id: 'st1',
      name: 'سارة',
      is_registered: true,
      classroom_id: 'c1',
      classroom_name: 'فصل أ',
      grade_level: 4,
      teacher_id: 't1',
      teacher_name: 'معلمة'
    },
    {
      id: 'st2',
      name: 'نورة',
      is_registered: true,
      classroom_id: 'c1',
      classroom_name: 'فصل أ',
      grade_level: 4,
      teacher_id: 't1',
      teacher_name: 'معلمة'
    },
    {
      id: 'st3',
      name: 'هند',
      is_registered: true,
      classroom_id: 'c1',
      classroom_name: 'فصل أ',
      grade_level: 4,
      teacher_id: 't1',
      teacher_name: 'معلمة'
    },
    {
      id: 'st4',
      name: 'لمى',
      is_registered: true,
      classroom_id: 'c1',
      classroom_name: 'فصل أ',
      grade_level: 4,
      teacher_id: 't1',
      teacher_name: 'معلمة'
    }
  ],
  submissions: [
    {
      id: 'a',
      student_id: 'st1',
      story_id: 's1',
      story_title: 'قصة 1',
      form_id: 'f1',
      grade: 60,
      voice_grade: 50,
      submitted_at: '2026-01-01T10:00:00.000Z',
      graded_at: '2026-01-01T11:00:00.000Z',
      status: 'graded',
      has_audio: true
    },
    {
      id: 'b',
      student_id: 'st1',
      story_id: 's1',
      story_title: 'قصة 1',
      form_id: 'f1',
      grade: 80,
      voice_grade: 70,
      submitted_at: '2026-02-01T10:00:00.000Z',
      graded_at: '2026-02-01T11:00:00.000Z',
      status: 'graded',
      has_audio: true
    },
    {
      id: 'c',
      student_id: 'st2',
      story_id: 's2',
      story_title: 'قصة 2',
      form_id: 'f2',
      grade: 90,
      voice_grade: 90,
      submitted_at: '2026-01-15T10:00:00.000Z',
      graded_at: '2026-01-15T11:00:00.000Z',
      status: 'graded',
      has_audio: true
    },
    {
      id: 'd',
      student_id: 'st3',
      story_id: 's1',
      story_title: 'قصة 1',
      form_id: 'f1',
      grade: 0,
      voice_grade: 40,
      submitted_at: '2026-01-02T10:00:00.000Z',
      graded_at: '2026-01-02T11:00:00.000Z',
      status: 'graded',
      has_audio: true
    },
    {
      id: 'e',
      student_id: 'st3',
      story_id: 's2',
      story_title: 'قصة 2',
      form_id: 'f2',
      grade: 20,
      voice_grade: 30,
      submitted_at: '2026-01-02T10:00:00.000Z',
      graded_at: '2026-01-02T12:00:00.000Z',
      status: 'graded',
      has_audio: false
    },
    {
      id: 'f',
      student_id: 'st4',
      story_id: 's1',
      story_title: 'قصة 1',
      form_id: 'f1',
      grade: 70,
      voice_grade: null,
      submitted_at: '2026-03-01T10:00:00.000Z',
      graded_at: '2026-03-01T11:00:00.000Z',
      status: 'graded',
      has_audio: false
    },
    {
      id: 'g',
      student_id: 'st4',
      story_id: 's2',
      story_title: 'قصة 2',
      form_id: 'f2',
      grade: 90,
      voice_grade: null,
      submitted_at: '2026-03-10T10:00:00.000Z',
      graded_at: '2026-03-10T11:00:00.000Z',
      status: 'graded',
      has_audio: false
    }
  ]
}

const tied = sortSubmissionsChronologically([
  dataset.submissions[4],
  dataset.submissions[3]
])
assert.equal(tied[0].id, 'd')
assert.equal(tied[1].id, 'e')

const zeroFirst = computeMetricDelta(0, 20, true)
assert.equal(zeroFirst.points, 20)
assert.equal(zeroFirst.relativePercent, null)

assert.equal(classifyImprovement(25, true), 'high')
assert.equal(classifyImprovement(12, true), 'moderate')
assert.equal(classifyImprovement(4, true), 'limited')
assert.equal(classifyImprovement(0, true), 'stable')
assert.equal(classifyImprovement(-3, true), 'decline')
assert.equal(classifyImprovement(null, false), 'insufficient')

const result = analyzeImpact(dataset, { ...createEmptyFilters(), assessmentType: 'overall' })
const sara = result.filteredProfiles.find((p) => p.student.id === 'st1')!
const nora = result.filteredProfiles.find((p) => p.student.id === 'st2')!
const hind = result.filteredProfiles.find((p) => p.student.id === 'st3')!
const lama = result.filteredProfiles.find((p) => p.student.id === 'st4')!

assert.equal(sara.overall.first, 55)
assert.equal(sara.overall.last, 75)
assert.equal(sara.primaryPoints, 20)
assert.equal(sara.sameStoryComparable, true)
assert.equal(nora.level, 'insufficient')
assert.equal(result.kpis.participatingStudents >= 3, true)
assert.equal(result.kpis.eligibleForImprovement >= 2, true)
assert.equal(hind.voice.points, -10)
assert.equal(lama.voice.first, null)
assert.equal(lama.voice.last, null)
assert.equal(lama.comprehension.points, 20)
assert.equal(
  result.kpis.averages.eligibleCount,
  result.filteredProfiles.filter((p) => p.level !== 'insufficient').length
)

const portfolio = buildStudentPortfolioMetrics(sara, result.profiles)
assert.equal(portfolio.storiesRead, 1)
assert.equal(portfolio.highestOverall, 75)
assert.equal(portfolio.masteryGap, 10)
assert.ok(portfolio.recommendations.length >= 1)
assert.equal(portfolio.timeline.length, 2)
assert.equal(portfolio.timeline[1].deltaOverall, 20)

const single = buildStudentPortfolioMetrics(nora, result.profiles)
assert.equal(single.timeline.length, 1)
assert.equal(single.timeline[0].deltaOverall, null)

console.log('selftest-impact-engine: PASS')
