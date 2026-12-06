-- Read-only verification after applying 20261206090000_add_impact_dataset_rpcs.sql

SELECT
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS args
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('teacher_get_impact_dataset', 'admin_get_impact_dataset')
ORDER BY 1;
