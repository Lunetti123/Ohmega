-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega v4.3 — Adjust Hours and Clean Diary Activities
--
-- Objective:
--   1. Delete all messy/ghost activities for "Diferencial Eletrônico"
--   2. Re-create exactly 10 activities with correct hours and team distribution
--      to ensure Lucas = 21h, Wagner = 21h, Misael = 11h, Matheus = 6h.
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
  d1 DATE := CURRENT_DATE - INTERVAL '10 days';
  d2 DATE := CURRENT_DATE - INTERVAL '9 days';
  d3 DATE := CURRENT_DATE - INTERVAL '8 days';
  d4 DATE := CURRENT_DATE - INTERVAL '7 days';
  d5 DATE := CURRENT_DATE - INTERVAL '6 days';
  d6 DATE := CURRENT_DATE - INTERVAL '5 days';
  d7 DATE := CURRENT_DATE - INTERVAL '4 days';
  d8 DATE := CURRENT_DATE - INTERVAL '3 days';
  d9 DATE := CURRENT_DATE - INTERVAL '2 days';
  d10 DATE := CURRENT_DATE - INTERVAL '1 days';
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

  IF lucas_id IS NULL OR wagner_id IS NULL OR misael_id IS NULL OR matheus_id IS NULL THEN
    RAISE EXCEPTION 'Não foi possível encontrar todos os usuários da equipe.';
  END IF;

  -- 1. Remover TODAS as atividades existentes deste projeto para limpar a sujeira/perfis errados
  DELETE FROM public.project_activities WHERE project_id = project_uuid;

  -- 2. Recriar com distribuição exata

  -- A1: Reunião de Alinhamento (1h) -> Todos (Lucas 1, Wag 1, Mis 1, Mat 1)
  INSERT INTO public.project_activities 
    (project_id, title, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Reunião de Alinhamento — ESP32 vs Arduino', d1, 1, 'reuniao', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name),
       jsonb_build_object('id', misael_id, 'name', misael_name),
       jsonb_build_object('id', matheus_id, 'name', matheus_name)
     ));

  -- A2: Pesquisa e Definição de Hardware (2h) -> Lucas, Wagner, Misael (Lucas 3, Wag 3, Mis 3, Mat 1)
  INSERT INTO public.project_activities 
    (project_id, title, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Pesquisa e Definição de Hardware', d2, 2, 'pesquisa', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name),
       jsonb_build_object('id', misael_id, 'name', misael_name)
     ));

  -- A3: Início da Montagem Física — Chassi 4WD (4h) -> Wagner, Misael, Matheus (Lucas 3, Wag 7, Mis 7, Mat 5)
  INSERT INTO public.project_activities 
    (project_id, title, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Início da Montagem Física — Chassi 4WD', d3, 4, 'pratica', wagner_id, wagner_name, 
     jsonb_build_array(
       jsonb_build_object('id', wagner_id, 'name', wagner_name),
       jsonb_build_object('id', misael_id, 'name', misael_name),
       jsonb_build_object('id', matheus_id, 'name', matheus_name)
     ));

  -- A4: Firmware — Calibração e Cinemática (5h) -> Lucas (Lucas 8, Wag 7, Mis 7, Mat 5)
  INSERT INTO public.project_activities 
    (project_id, title, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Firmware — Calibração do Servo e Algoritmo de Ackermann', d4, 5, 'desenvolvimento', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name)
     ));

  -- A5: Identificação do Problema de Alimentação (2h) -> Lucas, Wagner (Lucas 10, Wag 9, Mis 7, Mat 5)
  INSERT INTO public.project_activities 
    (project_id, title, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Identificação do Problema de Alimentação', d5, 2, 'teste', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name)
     ));

  -- A6: Construção do Circuito Regulador LM350T (3h) -> Wagner, Misael (Lucas 10, Wag 12, Mis 10, Mat 5)
  INSERT INTO public.project_activities 
    (project_id, title, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Implementação — Circuito Regulador LM350T', d6, 3, 'pratica', wagner_id, wagner_name, 
     jsonb_build_array(
       jsonb_build_object('id', wagner_id, 'name', wagner_name),
       jsonb_build_object('id', misael_id, 'name', misael_name)
     ));

  -- A7: Integração de Chassi e Eletrônica (4h) -> Lucas, Wagner (Lucas 14, Wag 16, Mis 10, Mat 5)
  INSERT INTO public.project_activities 
    (project_id, title, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Integração de Chassi e Eletrônica', d7, 4, 'pratica', wagner_id, wagner_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name)
     ));

  -- A8: Testes em Bancada e Debugging de Sinal (4h) -> Lucas, Wagner (Lucas 18, Wag 20, Mis 10, Mat 5)
  INSERT INTO public.project_activities 
    (project_id, title, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Testes em Bancada e Debugging de Sinal', d8, 4, 'teste', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name)
     ));

  -- A9: Validação Prática e Apresentação (1h) -> Todos (Lucas 19, Wag 21, Mis 11, Mat 6)
  INSERT INTO public.project_activities 
    (project_id, title, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Validação Prática Final — Projeto Concluído', d9, 1, 'pratica', wagner_id, wagner_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name),
       jsonb_build_object('id', misael_id, 'name', misael_name),
       jsonb_build_object('id', matheus_id, 'name', matheus_name)
     ));

  -- A10: Desenvolvimento do Dashboard Web (2h) -> Lucas (Lucas 21, Wag 21, Mis 11, Mat 6)
  INSERT INTO public.project_activities 
    (project_id, title, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Desenvolvimento do Dashboard Web UI/UX', d10, 2, 'desenvolvimento', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name)
     ));

  RAISE NOTICE 'Diário de Atividades foi resetado e recriado com horas corrigidas!';
END $$;
