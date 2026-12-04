-- ESGRIMA — ressources vidéo / liens par technique (ESG-0008)
-- Rollback : alter table public.esg_techniques drop column resources;
alter table public.esg_techniques
  add column resources jsonb not null default '[]'::jsonb
  check (jsonb_typeof(resources) = 'array' and jsonb_array_length(resources) <= 30);
