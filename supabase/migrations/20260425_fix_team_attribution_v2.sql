-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega v4.3 — Fix: Correct Team Attribution for ALL Activities & Tasks (v2)
--
-- Restores real profiles from the public.users database matching the exact emails.
--
-- Team:
--   Lucas (Roraima) (lucascites2@gmail.com) → Firmware, Software
--   Wagner          (wagnerahnert22@gmail.com) → Montagem e Integração
--   Misael          (misaelfrf@gmail.com)       → Montagem e Integração
--   Matheus         (ttu.dourado@gmail.com)   → Montagem e Integração
-- ═══════════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  project_uuid UUID;
  lucas_id UUID;
  lucas_name TEXT;
  wagner_id UUID;
  wagner_name TEXT;
  misael_id UUID;
  misael_name TEXT;
  matheus_id UUID;
  matheus_name TEXT;
BEGIN
  -- Buscar o projeto
  SELECT id INTO project_uuid FROM public.projects WHERE title ILIKE '%Diferencial Eletrônico%' LIMIT 1;
  IF project_uuid IS NULL THEN
    RAISE NOTICE 'Projeto Diferencial Eletrônico não encontrado.';
    RETURN;
  END IF;

  -- Buscar os IDs e nomes reais e exatos do banco
  SELECT id, name INTO lucas_id, lucas_name FROM public.users WHERE email = 'lucascites2@gmail.com' LIMIT 1;
  SELECT id, name INTO wagner_id, wagner_name FROM public.users WHERE email = 'wagnerahnert22@gmail.com' LIMIT 1;
  SELECT id, name INTO misael_id, misael_name FROM public.users WHERE email = 'misaelfrf@gmail.com' LIMIT 1;
  SELECT id, name INTO matheus_id, matheus_name FROM public.users WHERE email = 'ttu.dourado@gmail.com' LIMIT 1;

  -- Se algum não for encontrado, aborte em vez de criar perfis falsos
  IF lucas_id IS NULL OR wagner_id IS NULL OR misael_id IS NULL OR matheus_id IS NULL THEN
    RAISE EXCEPTION 'Não foi possível encontrar todos os usuários da equipe. Verifique os e-mails no banco de dados!';
  END IF;

  RAISE NOTICE 'Projeto: % | Lucas: % | Wagner: % | Misael: % | Matheus: %', 
    project_uuid, lucas_name, wagner_name, misael_name, matheus_name;

  -- ═══════════════════════════════════════════════════════════════
  -- ATIVIDADES (DIÁRIO) — Corrigir participant_users
  -- ═══════════════════════════════════════════════════════════════

  -- 1. "Reunião de Alinhamento — ESP32 vs Arduino"
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Reunião de Alinhamento%' AND project_id = project_uuid;

  -- 2. "Pesquisa e Definição de Hardware"
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Pesquisa%Hardware%' AND project_id = project_uuid;

  -- 3. "Início da Montagem Física — Chassi 4WD"
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Montagem Física%' AND project_id = project_uuid;

  -- 4. "Firmware — Calibração do Servo Motor"
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name)
  )
  WHERE title ILIKE '%Calibração do Servo%' AND project_id = project_uuid;

  -- 5. "Identificação do Problema de Alimentação"
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Identificação%Alimentação%' AND project_id = project_uuid;

  -- 6. "Implementação — Reguladores LM317 + LM350T"
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Reguladores LM%' AND project_id = project_uuid;

  -- 7. "Diagnóstico — Interferência Elétrica do Servo"
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Diagnóstico%Interferência%' AND project_id = project_uuid;

  -- Catch-all
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE project_id = project_uuid
    AND (title ILIKE '%Reunião%' OR title ILIKE '%Teste%' OR title ILIKE '%Validação%' OR title ILIKE '%Decisão%')
    AND jsonb_array_length(participant_users) <= 1;

  -- ═══════════════════════════════════════════════════════════════
  -- TAREFAS (KANBAN) — Corrigir assigned_users
  -- ═══════════════════════════════════════════════════════════════

  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(jsonb_build_object('id', lucas_id, 'name', lucas_name))
  WHERE title ILIKE '%Calibração%Servo%' AND project_id = project_uuid;

  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(jsonb_build_object('id', lucas_id, 'name', lucas_name))
  WHERE title ILIKE '%Algoritmo%Cinemática%' AND project_id = project_uuid;

  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Alimentação Temporária%' AND project_id = project_uuid;

  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Bancada%Montagem%' AND project_id = project_uuid;

  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(jsonb_build_object('id', lucas_id, 'name', lucas_name))
  WHERE title ILIKE '%Interface Web%' AND project_id = project_uuid;

  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Troca Servo%' AND project_id = project_uuid;

  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Conversor Buck%' AND project_id = project_uuid;

  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Encoders%' AND project_id = project_uuid;

  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Migração%Chassi%' AND project_id = project_uuid;

  RAISE NOTICE 'Atribuições de equipe corrigidas com os perfis exatos do banco de dados!';
END $$;
