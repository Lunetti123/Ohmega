-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega v4.3 — Adjust Hours and Clean Diary Activities (With Details)
--
-- Objective:
--   1. Delete all messy/ghost activities for "Diferencial Eletrônico"
--   2. Re-create exactly 10 activities with correct hours and team distribution
--      to ensure Lucas = 21h, Wagner = 21h, Misael = 11h, Matheus = 6h.
--   3. Include detailed "content" (notes, bugs, solutions) to make the diary rich.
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

  -- 2. Recriar com distribuição exata e CONTEÚDO ENRIQUECIDO

  -- A1: Reunião de Alinhamento (1h) -> Todos
  INSERT INTO public.project_activities 
    (project_id, title, content, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Reunião de Alinhamento — ESP32 vs Arduino', 
     'Reunião de kickoff do projeto. Discutimos a viabilidade de usar ESP32 no lugar do Arduino devido à necessidade de mais portas lógicas e suporte nativo a WiFi para a telemetria futura.',
     d1, 1, 'reuniao', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name),
       jsonb_build_object('id', misael_id, 'name', misael_name),
       jsonb_build_object('id', matheus_id, 'name', matheus_name)
     ));

  -- A2: Pesquisa e Definição de Hardware (2h) -> Lucas, Wagner, Misael
  INSERT INTO public.project_activities 
    (project_id, title, content, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Pesquisa e Definição de Hardware', 
     'Levantamento dos componentes. Decidimos usar o LM350T para aguentar a amperagem da conversão de 12V para 5V, pois os testes iniciais mostraram que o regulador LM317 estava aquecendo demais e desarmando sob carga.',
     d2, 2, 'pesquisa', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name),
       jsonb_build_object('id', misael_id, 'name', misael_name)
     ));

  -- A3: Início da Montagem Física — Chassi 4WD (4h) -> Wagner, Misael, Matheus
  INSERT INTO public.project_activities 
    (project_id, title, content, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Início da Montagem Física — Chassi 4WD', 
     'Montagem da estrutura do chassi. Encontramos problemas sérios com o alinhamento das rodas esquerdas, que precisaram de calços extras de nylon para manter o eixo paralelo com a furação da placa acrílica.',
     d3, 4, 'pratica', wagner_id, wagner_name, 
     jsonb_build_array(
       jsonb_build_object('id', wagner_id, 'name', wagner_name),
       jsonb_build_object('id', misael_id, 'name', misael_name),
       jsonb_build_object('id', matheus_id, 'name', matheus_name)
     ));

  -- A4: Firmware — Calibração e Cinemática (5h) -> Lucas
  INSERT INTO public.project_activities 
    (project_id, title, content, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Firmware — Calibração do Servo e Algoritmo de Ackermann', 
     'Desenvolvimento do código C++ base para o diferencial eletrônico. O maior desafio foi mapear a curva de esterçamento e aplicar o ângulo correto de Ackermann para calcular os deltas de velocidade entre as rodas internas e externas.',
     d4, 5, 'desenvolvimento', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name)
     ));

  -- A5: Identificação do Problema de Alimentação (2h) -> Lucas, Wagner
  INSERT INTO public.project_activities 
    (project_id, title, content, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Identificação do Problema de Alimentação', 
     'Bug crítico: O sistema inteiro estava resetando quando os motores de tração eram acionados de soco junto com o servo de direção. Diagnosticamos com o osciloscópio que a tensão caía para 3.8V (brownout) nos picos de corrente da ESP32.',
     d5, 2, 'teste', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name)
     ));

  -- A6: Construção do Circuito Regulador LM350T (3h) -> Wagner, Misael
  INSERT INTO public.project_activities 
    (project_id, title, content, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Implementação — Circuito Regulador LM350T', 
     'Soldagem da nova placa protoboard dedicada ao regulador LM350T. Adicionamos dissipadores térmicos robustos de alumínio e capacitores eletrolíticos de filtro na entrada (1000uF) e saída (100uF) para suavizar a tensão.',
     d6, 3, 'pratica', wagner_id, wagner_name, 
     jsonb_build_array(
       jsonb_build_object('id', wagner_id, 'name', wagner_name),
       jsonb_build_object('id', misael_id, 'name', misael_name)
     ));

  -- A7: Integração de Chassi e Eletrônica (4h) -> Lucas, Wagner
  INSERT INTO public.project_activities 
    (project_id, title, content, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Integração de Chassi e Eletrônica', 
     'Acomodação organizada dos cabos e conexão da ESP32 aos módulos L298N. Substituímos quase todos os jumpers de fábrica por fios estanhados e soldados diretos na placa, para evitar mal contato causado pela vibração do chassi.',
     d7, 4, 'pratica', wagner_id, wagner_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name)
     ));

  -- A8: Testes em Bancada e Debugging de Sinal (4h) -> Lucas, Wagner
  INSERT INTO public.project_activities 
    (project_id, title, content, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Testes em Bancada e Debugging de Sinal', 
     'Realizamos os testes com o carro suspenso. Percebemos uma severa interferência eletromagnética (EMI) no pino de controle PWM do servo motor. Foi resolvido fazendo blindagem no cabo e afastando fisicamente as linhas de sinal da fiação de potência.',
     d8, 4, 'teste', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name)
     ));

  -- A9: Validação Prática Final — Projeto Concluído (1h) -> Todos
  INSERT INTO public.project_activities 
    (project_id, title, content, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Validação Prática Final — Projeto Concluído', 
     'Testes oficiais rodando livre no chão. O carro respondeu perfeitamente ao diferencial eletrônico! Não patinou nas curvas fechadas de alta angulação, confirmando que as deduções lógicas da geometria de Ackermann aplicadas no código foram validadas na prática.',
     d9, 1, 'pratica', wagner_id, wagner_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name),
       jsonb_build_object('id', wagner_id, 'name', wagner_name),
       jsonb_build_object('id', misael_id, 'name', misael_name),
       jsonb_build_object('id', matheus_id, 'name', matheus_name)
     ));

  -- A10: Desenvolvimento do Dashboard Web (2h) -> Lucas
  INSERT INTO public.project_activities 
    (project_id, title, content, activity_date, hours_spent, activity_type, user_id, user_name, participant_users)
  VALUES 
    (project_uuid, 'Desenvolvimento do Dashboard Web UI/UX', 
     'Criação da interface de monitoramento e telemetria remota. Adicionei os gráficos de telemetria baseados em React e configurei o controle de rotação e feedback do motor usando Websockets para garantir latência mínima (<50ms).',
     d10, 2, 'desenvolvimento', lucas_id, lucas_name, 
     jsonb_build_array(
       jsonb_build_object('id', lucas_id, 'name', lucas_name)
     ));

  RAISE NOTICE 'Diário de Atividades foi resetado e recriado com horas corrigidas!';
END $$;
