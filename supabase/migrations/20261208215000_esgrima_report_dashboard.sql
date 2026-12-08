-- Rollback after reverting the app: export curated dashboards before removing the column.
alter table public.esg_session_reports
  add column dashboard jsonb check (dashboard is null or jsonb_typeof(dashboard) = 'object');
