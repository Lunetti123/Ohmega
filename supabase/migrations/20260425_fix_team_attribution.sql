-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega v4.2 — Fix: Correct Team Attribution for ALL Activities & Tasks
--
-- The previous migration just copied the single user_id into the array.
-- This script corrects EVERY activity and task in the Diferencial Eletrônico
-- project with the REAL team members who participated, based on the project logs.
--
-- Team:
--   Lucas  (lucascrltes2@gmail.com)  → Firmware, Software, Lógica de Controle
--   Wagner (wagnerrahnert22@gmail.com) → Montagem e Integração
--   Misael (misaelfr@gmail.com)       → Montagem e Integração
--   Matheus (ttu.dourado@gmail.com)   → Montagem e Integração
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

  -- Buscar os IDs reais dos usuários
  SELECT id, name INTO lucas_id, lucas_name FROM public.users WHERE email = 'lucascrltes2@gmail.com' LIMIT 1;
  SELECT id, name INTO wagner_id, wagner_name FROM public.users WHERE email = 'wagnerrahnert22@gmail.com' LIMIT 1;
  SELECT id, name INTO misael_id, misael_name FROM public.users WHERE email = 'misaelfr@gmail.com' LIMIT 1;
  SELECT id, name INTO matheus_id, matheus_name FROM public.users WHERE email = 'ttu.dourado@gmail.com' LIMIT 1;

  -- Fallback names se name for null
  IF lucas_name IS NULL THEN lucas_name := 'Lucas'; END IF;
  IF wagner_name IS NULL THEN wagner_name := 'Wagner'; END IF;
  IF misael_name IS NULL THEN misael_name := 'Misael'; END IF;
  IF matheus_name IS NULL THEN matheus_name := 'Matheus'; END IF;

  RAISE NOTICE 'Projeto: % | Lucas: % | Wagner: % | Misael: % | Matheus: %', 
    project_uuid, lucas_id, wagner_id, misael_id, matheus_id;

  -- ═══════════════════════════════════════════════════════════════
  -- ATIVIDADES (DIÁRIO) — Corrigir participant_users
  -- ═══════════════════════════════════════════════════════════════

  -- 1. "Reunião de Alinhamento — ESP32 vs Arduino"
  -- Log seção 3: "os quatro integrantes se reuniram" → EQUIPE TODA
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Reunião de Alinhamento%' AND project_id = project_uuid;

  -- 2. "Pesquisa e Definição de Hardware"
  -- Log seção 5: "a equipe listou e avaliou os componentes" → EQUIPE TODA
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Pesquisa%Hardware%' AND project_id = project_uuid;

  -- 3. "Início da Montagem Física — Chassi 4WD"
  -- Log seção 7.1: "Wagner, Misael e Matheus estão ativamente instalando" → 3 membros
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Montagem Física%' AND project_id = project_uuid;

  -- 4. "Firmware — Calibração do Servo Motor"
  -- Log seção 7.2: "Lucas está desenvolvendo o código" → SÓ LUCAS
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name)
  )
  WHERE title ILIKE '%Calibração do Servo%' AND project_id = project_uuid;

  -- 5. "Identificação do Problema de Alimentação"
  -- Log seção 7.3: "a equipe identificou um problema" → EQUIPE TODA
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Identificação%Alimentação%' AND project_id = project_uuid;

  -- 6. "Implementação — Reguladores LM317 + LM350T"
  -- Log seção 8.1/8.2: montagem elétrica → Wagner, Misael, Matheus
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Reguladores LM%' AND project_id = project_uuid;

  -- 7. "Diagnóstico — Interferência Elétrica do Servo"
  -- Log seção 8.2: problema identificado pela equipe → EQUIPE TODA
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Diagnóstico%Interferência%' AND project_id = project_uuid;

  -- 8. "Validação Final — Projeto Concluído"
  -- Log seção 10: validação do sistema completo → EQUIPE TODA
  UPDATE public.project_activities
  SET participant_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Validação Final%' AND project_id = project_uuid;

  -- Catch-all: qualquer atividade deste projeto que ainda tenha array vazio ou com 1 item genérico
  -- Se title contém "Reunião" ou "Teste" → equipe toda (decisões coletivas)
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

  -- "Calibração do Servo" → Lucas (firmware)
  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name)
  )
  WHERE title ILIKE '%Calibração%Servo%' AND project_id = project_uuid;

  -- "Algoritmo de Cinemática" → Lucas (firmware)
  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name)
  )
  WHERE title ILIKE '%Algoritmo%Cinemática%' AND project_id = project_uuid;

  -- "Alimentação Temporária" → Equipe toda (decisão coletiva + montagem)
  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Alimentação Temporária%' AND project_id = project_uuid;

  -- "Bancada e Montagem" → Wagner, Misael, Matheus (integração física)
  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Bancada%Montagem%' AND project_id = project_uuid;

  -- "Interface Web & Dashboard WebSocket" → Lucas (software)
  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name)
  )
  WHERE title ILIKE '%Interface Web%' AND project_id = project_uuid;

  -- "Troca Servo → Motor de Passo" → Equipe toda (decisão + execução)
  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Troca Servo%' AND project_id = project_uuid;

  -- "Conversor Buck" → Equipe toda (melhoria futura coletiva)
  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Conversor Buck%' AND project_id = project_uuid;

  -- "Encoders e Controle em Malha Fechada (PID)" → Equipe toda
  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', lucas_id, 'name', lucas_name),
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Encoders%' AND project_id = project_uuid;

  -- "Migração do Chassi" → Wagner, Misael, Matheus (montagem)
  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', wagner_id, 'name', wagner_name),
    jsonb_build_object('id', misael_id, 'name', misael_name),
    jsonb_build_object('id', matheus_id, 'name', matheus_name)
  )
  WHERE title ILIKE '%Migração%Chassi%' AND project_id = project_uuid;

  -- Catch-all fallback: qualquer tarefa deste projeto que ainda tem assigned_users vazio
  -- mas tem assigned_to preenchido → manter o single user no array
  UPDATE public.project_tasks
  SET assigned_users = jsonb_build_array(
    jsonb_build_object('id', assigned_to, 'name', COALESCE(assigned_to_name, 'Membro'))
  )
  WHERE project_id = project_uuid
    AND assigned_to IS NOT NULL
    AND (assigned_users IS NULL OR jsonb_array_length(assigned_users) = 0);

  RAISE NOTICE 'Atribuições de equipe corrigidas com sucesso!';
END $$;
