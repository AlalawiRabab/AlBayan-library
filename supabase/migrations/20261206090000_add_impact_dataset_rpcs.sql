-- Additive read-only RPCs for analytics impact dashboards.
-- Does NOT mutate student_submissions, recordings, or grades.
-- Does NOT return audio_url values (has_audio boolean only).

CREATE OR REPLACE FUNCTION public.teacher_get_impact_dataset(
  teacher_access_code text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  teacher_record public.teachers%ROWTYPE;
BEGIN
  SELECT t.*
  INTO teacher_record
  FROM public.teachers AS t
  WHERE t.access_code = btrim(teacher_access_code)
    AND t.is_active IS TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN (
    WITH active_classrooms AS (
      SELECT c.id, c.name, c.grade, c.teacher_id
      FROM public.classrooms AS c
      WHERE c.teacher_id = teacher_record.id
        AND c.is_active IS TRUE
    ),
    student_memberships AS (
      SELECT
        s.id AS student_id,
        ac.id AS classroom_id
      FROM public.student_classrooms AS sc
      JOIN public.students AS s ON s.id = sc.student_id
      JOIN active_classrooms AS ac ON ac.id = sc.classroom_id

      UNION ALL

      SELECT
        s.id AS student_id,
        ac.id AS classroom_id
      FROM public.students AS s
      JOIN active_classrooms AS ac ON ac.id = s.classroom_id
      WHERE NOT EXISTS (
        SELECT 1
        FROM public.student_classrooms AS sc
        JOIN public.classrooms AS c
          ON c.id = sc.classroom_id
         AND c.is_active IS TRUE
        WHERE sc.student_id = s.id
      )
    ),
    scoped_students AS (
      SELECT DISTINCT
        s.id,
        s.name,
        s.is_registered,
        sm.classroom_id,
        ac.name AS classroom_name,
        ac.grade AS grade_level,
        teacher_record.id AS teacher_id,
        teacher_record.name AS teacher_name
      FROM student_memberships AS sm
      JOIN public.students AS s ON s.id = sm.student_id
      JOIN active_classrooms AS ac ON ac.id = sm.classroom_id
    ),
    scoped_student_ids AS (
      SELECT DISTINCT ss.id
      FROM scoped_students AS ss
    ),
    scoped_submissions AS (
      SELECT
        sub.id,
        sub.student_id,
        sub.story_id,
        st.title_arabic AS story_title,
        sub.form_template_id AS form_id,
        sub.grade,
        sub.voice_grade,
        sub.submitted_at,
        sub.graded_at,
        sub.status,
        (
          sub.audio_url IS NOT NULL
          AND btrim(sub.audio_url) <> ''
        ) AS has_audio
      FROM public.student_submissions AS sub
      JOIN scoped_student_ids AS ssi ON ssi.id = sub.student_id
      LEFT JOIN public.stories AS st ON st.id = sub.story_id
    ),
    scoped_stories AS (
      SELECT DISTINCT
        st.id,
        st.title_arabic AS title,
        st.grade_level
      FROM public.stories AS st
      WHERE (st.is_active IS TRUE OR st.is_active IS NULL)
        AND EXISTS (
          SELECT 1
          FROM active_classrooms AS ac
          WHERE ac.grade = st.grade_level
        )
        AND (
          st.author_teacher_id IS NULL
          OR st.author_teacher_id = teacher_record.id
        )
    )
    SELECT json_build_object(
      'generated_at', statement_timestamp(),
      'scope', 'teacher',
      'students', (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'id', ss.id,
              'name', ss.name,
              'is_registered', ss.is_registered,
              'classroom_id', ss.classroom_id,
              'classroom_name', ss.classroom_name,
              'grade_level', ss.grade_level,
              'teacher_id', ss.teacher_id,
              'teacher_name', ss.teacher_name
            )
            ORDER BY ss.grade_level, ss.classroom_name, ss.name, ss.id
          ),
          '[]'::json
        )
        FROM scoped_students AS ss
      ),
      'submissions', (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'id', sub.id,
              'student_id', sub.student_id,
              'story_id', sub.story_id,
              'story_title', sub.story_title,
              'form_id', sub.form_id,
              'grade', sub.grade,
              'voice_grade', sub.voice_grade,
              'submitted_at', sub.submitted_at,
              'graded_at', sub.graded_at,
              'status', sub.status,
              'has_audio', sub.has_audio
            )
            ORDER BY sub.submitted_at DESC NULLS LAST, sub.id
          ),
          '[]'::json
        )
        FROM scoped_submissions AS sub
      ),
      'stories', (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'id', st.id,
              'title', st.title,
              'grade_level', st.grade_level
            )
            ORDER BY st.grade_level, st.title, st.id
          ),
          '[]'::json
        )
        FROM scoped_stories AS st
      ),
      'classrooms', (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'id', ac.id,
              'name', ac.name,
              'grade', ac.grade,
              'teacher_id', ac.teacher_id,
              'teacher_name', teacher_record.name
            )
            ORDER BY ac.grade, ac.name, ac.id
          ),
          '[]'::json
        )
        FROM active_classrooms AS ac
      ),
      'teachers', '[]'::json
    )
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.teacher_get_impact_dataset(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.teacher_get_impact_dataset(text)
  TO anon, authenticated;


CREATE OR REPLACE FUNCTION public.admin_get_impact_dataset(
  admin_access_code text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  admin_id uuid;
BEGIN
  SELECT a.id
  INTO admin_id
  FROM public.admins AS a
  WHERE a.access_code = btrim(admin_access_code)
    AND a.is_active IS TRUE;

  IF admin_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN (
    WITH active_classrooms AS (
      SELECT
        c.id,
        c.name,
        c.grade,
        c.teacher_id,
        t.name AS teacher_name
      FROM public.classrooms AS c
      LEFT JOIN public.teachers AS t ON t.id = c.teacher_id
      WHERE c.is_active IS TRUE
    ),
    student_memberships AS (
      SELECT
        s.id AS student_id,
        ac.id AS classroom_id
      FROM public.student_classrooms AS sc
      JOIN public.students AS s ON s.id = sc.student_id
      JOIN active_classrooms AS ac ON ac.id = sc.classroom_id

      UNION ALL

      SELECT
        s.id AS student_id,
        ac.id AS classroom_id
      FROM public.students AS s
      JOIN active_classrooms AS ac ON ac.id = s.classroom_id
      WHERE NOT EXISTS (
        SELECT 1
        FROM public.student_classrooms AS sc
        JOIN public.classrooms AS c
          ON c.id = sc.classroom_id
         AND c.is_active IS TRUE
        WHERE sc.student_id = s.id
      )
    ),
    scoped_students AS (
      SELECT DISTINCT
        s.id,
        s.name,
        s.is_registered,
        sm.classroom_id,
        ac.name AS classroom_name,
        ac.grade AS grade_level,
        ac.teacher_id,
        ac.teacher_name
      FROM student_memberships AS sm
      JOIN public.students AS s ON s.id = sm.student_id
      JOIN active_classrooms AS ac ON ac.id = sm.classroom_id
    ),
    scoped_student_ids AS (
      SELECT DISTINCT ss.id
      FROM scoped_students AS ss
    ),
    scoped_submissions AS (
      SELECT
        sub.id,
        sub.student_id,
        sub.story_id,
        st.title_arabic AS story_title,
        sub.form_template_id AS form_id,
        sub.grade,
        sub.voice_grade,
        sub.submitted_at,
        sub.graded_at,
        sub.status,
        (
          sub.audio_url IS NOT NULL
          AND btrim(sub.audio_url) <> ''
        ) AS has_audio
      FROM public.student_submissions AS sub
      JOIN scoped_student_ids AS ssi ON ssi.id = sub.student_id
      LEFT JOIN public.stories AS st ON st.id = sub.story_id
    ),
    scoped_stories AS (
      SELECT DISTINCT
        st.id,
        st.title_arabic AS title,
        st.grade_level
      FROM public.stories AS st
      WHERE (st.is_active IS TRUE OR st.is_active IS NULL)
        AND EXISTS (
          SELECT 1
          FROM active_classrooms AS ac
          WHERE ac.grade = st.grade_level
        )
    )
    SELECT json_build_object(
      'generated_at', statement_timestamp(),
      'scope', 'admin',
      'students', (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'id', ss.id,
              'name', ss.name,
              'is_registered', ss.is_registered,
              'classroom_id', ss.classroom_id,
              'classroom_name', ss.classroom_name,
              'grade_level', ss.grade_level,
              'teacher_id', ss.teacher_id,
              'teacher_name', ss.teacher_name
            )
            ORDER BY ss.grade_level, ss.classroom_name, ss.name, ss.id
          ),
          '[]'::json
        )
        FROM scoped_students AS ss
      ),
      'submissions', (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'id', sub.id,
              'student_id', sub.student_id,
              'story_id', sub.story_id,
              'story_title', sub.story_title,
              'form_id', sub.form_id,
              'grade', sub.grade,
              'voice_grade', sub.voice_grade,
              'submitted_at', sub.submitted_at,
              'graded_at', sub.graded_at,
              'status', sub.status,
              'has_audio', sub.has_audio
            )
            ORDER BY sub.submitted_at DESC NULLS LAST, sub.id
          ),
          '[]'::json
        )
        FROM scoped_submissions AS sub
      ),
      'stories', (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'id', st.id,
              'title', st.title,
              'grade_level', st.grade_level
            )
            ORDER BY st.grade_level, st.title, st.id
          ),
          '[]'::json
        )
        FROM scoped_stories AS st
      ),
      'classrooms', (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'id', ac.id,
              'name', ac.name,
              'grade', ac.grade,
              'teacher_id', ac.teacher_id,
              'teacher_name', ac.teacher_name
            )
            ORDER BY ac.grade, ac.name, ac.id
          ),
          '[]'::json
        )
        FROM active_classrooms AS ac
      ),
      'teachers', (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'id', t.id,
              'name', t.name,
              'assigned_grade', t.assigned_grade
            )
            ORDER BY t.assigned_grade NULLS LAST, t.name, t.id
          ),
          '[]'::json
        )
        FROM public.teachers AS t
        WHERE t.is_active IS TRUE
      )
    )
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_get_impact_dataset(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_impact_dataset(text)
  TO anon, authenticated;

-- Optional indexes (review separately; not applied here):
-- CREATE INDEX IF NOT EXISTS idx_student_submissions_student_submitted
--   ON public.student_submissions (student_id, submitted_at DESC);
