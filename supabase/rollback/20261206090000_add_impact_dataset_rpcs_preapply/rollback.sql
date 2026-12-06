-- Rollback for 20261206090000_add_impact_dataset_rpcs.sql
-- Safe: drops additive analytics RPCs only. No data changes.

DROP FUNCTION IF EXISTS public.teacher_get_impact_dataset(text);
DROP FUNCTION IF EXISTS public.admin_get_impact_dataset(text);
