-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega v4.1 — Migration: Multiple Assignees / Participants
--
-- Adds support for assigning multiple users to tasks and activities via JSONB arrays.
-- ═══════════════════════════════════════════════════════════════════════════════

-- 1. Add JSONB columns to support multiple users
ALTER TABLE public.project_tasks ADD COLUMN IF NOT EXISTS assigned_users jsonb DEFAULT '[]'::jsonb;
ALTER TABLE public.project_activities ADD COLUMN IF NOT EXISTS participant_users jsonb DEFAULT '[]'::jsonb;

-- 2. Migrate existing single assignees to the array if the array is empty
UPDATE public.project_tasks
SET assigned_users = jsonb_build_array(jsonb_build_object('id', assigned_to, 'name', assigned_to_name))
WHERE assigned_to IS NOT NULL AND jsonb_array_length(assigned_users) = 0;

UPDATE public.project_activities
SET participant_users = jsonb_build_array(jsonb_build_object('id', user_id, 'name', user_name))
WHERE user_id IS NOT NULL AND jsonb_array_length(participant_users) = 0;

-- 3. (Optional but recommended) Update specific tasks/activities for Diferencial Eletrônico
-- For "Validação Final — Projeto Concluído"
UPDATE public.project_activities
SET participant_users = jsonb_build_array(
  jsonb_build_object('id', user_id, 'name', 'Equipe Ohmega (Lucas, Wagner, Misael, Matheus)')
)
WHERE title ILIKE '%Validação Final%' AND project_id = (SELECT id FROM public.projects WHERE title ILIKE '%Diferencial Eletrônico%' LIMIT 1);

-- For "Identificação do Problema de Alimentação"
UPDATE public.project_activities
SET participant_users = jsonb_build_array(
  jsonb_build_object('id', user_id, 'name', 'Lucas'),
  jsonb_build_object('id', user_id, 'name', 'Matheus')
)
WHERE title ILIKE '%Identificação do Problema de Alimentação%' AND project_id = (SELECT id FROM public.projects WHERE title ILIKE '%Diferencial Eletrônico%' LIMIT 1);

