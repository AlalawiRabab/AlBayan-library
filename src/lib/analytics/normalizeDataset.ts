import type {
  ImpactClassroom,
  ImpactDataset,
  ImpactStory,
  ImpactStudent,
  ImpactSubmission,
  ImpactTeacher
} from '@/lib/analytics/types'

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value)
  return null
}

function asBoolean(value: unknown): boolean {
  return value === true
}

export function normalizeImpactDataset(raw: unknown, fallbackScope: 'teacher' | 'admin'): ImpactDataset {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>

  const students: ImpactStudent[] = asArray(data.students).map((item) => {
    const row = (item || {}) as Record<string, unknown>
    return {
      id: asString(row.id) || '',
      name: asString(row.name) || 'طالبة',
      is_registered: row.is_registered !== false,
      classroom_id: asString(row.classroom_id),
      classroom_name: asString(row.classroom_name),
      grade_level: asNumber(row.grade_level),
      teacher_id: asString(row.teacher_id),
      teacher_name: asString(row.teacher_name)
    }
  }).filter((student) => Boolean(student.id))

  const submissions: ImpactSubmission[] = asArray(data.submissions).map((item) => {
    const row = (item || {}) as Record<string, unknown>
    return {
      id: asString(row.id) || '',
      student_id: asString(row.student_id) || '',
      story_id: asString(row.story_id),
      story_title: asString(row.story_title),
      form_id: asString(row.form_id),
      grade: asNumber(row.grade),
      voice_grade: asNumber(row.voice_grade),
      submitted_at: asString(row.submitted_at),
      graded_at: asString(row.graded_at),
      status: asString(row.status),
      has_audio: asBoolean(row.has_audio)
    }
  }).filter((submission) => Boolean(submission.id && submission.student_id))

  const stories: ImpactStory[] = asArray(data.stories).map((item) => {
    const row = (item || {}) as Record<string, unknown>
    return {
      id: asString(row.id) || '',
      title: asString(row.title) || 'قصة',
      grade_level: asNumber(row.grade_level)
    }
  }).filter((story) => Boolean(story.id))

  const classrooms: ImpactClassroom[] = asArray(data.classrooms).map((item) => {
    const row = (item || {}) as Record<string, unknown>
    return {
      id: asString(row.id) || '',
      name: asString(row.name) || 'فصل',
      grade: asNumber(row.grade),
      teacher_id: asString(row.teacher_id),
      teacher_name: asString(row.teacher_name)
    }
  }).filter((classroom) => Boolean(classroom.id))

  const teachers: ImpactTeacher[] = asArray(data.teachers).map((item) => {
    const row = (item || {}) as Record<string, unknown>
    return {
      id: asString(row.id) || '',
      name: asString(row.name) || 'معلمة',
      assigned_grade: asNumber(row.assigned_grade)
    }
  }).filter((teacher) => Boolean(teacher.id))

  return {
    generated_at: asString(data.generated_at) || new Date().toISOString(),
    scope: data.scope === 'admin' || data.scope === 'teacher' ? data.scope : fallbackScope,
    students,
    submissions,
    stories,
    classrooms,
    teachers
  }
}
