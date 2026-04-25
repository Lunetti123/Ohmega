-- ==========================================
-- CORREÇÃO COMPLETA: PROJETO DIFERENCIAL ELETRÔNICO
-- Executar no SQL Editor do Supabase
-- 
-- Este script:
-- 1. Atualiza descrição, status e horas do projeto
-- 2. Remove atividades antigas incorretas
-- 3. Insere 13 atividades reais com equipe correta
-- 4. Atualiza tarefas existentes para concluída
-- 5. Adiciona tarefas novas (concluídas + futuras)
-- ==========================================

DO $$
DECLARE
    admin_id   UUID;  -- Lucas
    misael_id  UUID;
    matheus_id UUID;
    wagner_id  UUID;
    project_uuid UUID;
BEGIN
    -- ── 1. Resolver IDs dos usuários ──────────────────────────────
    SELECT id INTO admin_id   FROM auth.users WHERE email = 'lucascites2@gmail.com'   LIMIT 1;
    SELECT id INTO misael_id  FROM auth.users WHERE email = 'misaelfrf@gmail.com'     LIMIT 1;
    SELECT id INTO matheus_id FROM auth.users WHERE email = 'ttu.dourado@gmail.com'   LIMIT 1;
    SELECT id INTO wagner_id  FROM auth.users WHERE email = 'wagnerahnert22@gmail.com' LIMIT 1;

    IF admin_id IS NULL THEN
        SELECT id INTO admin_id FROM public.users WHERE role = 'admin' LIMIT 1;
    END IF;

    SELECT id INTO project_uuid FROM public.projects WHERE title = 'Diferencial Eletrônico' LIMIT 1;

    IF project_uuid IS NULL THEN
        RAISE NOTICE 'Projeto "Diferencial Eletrônico" não encontrado. Abortando.';
        RETURN;
    END IF;

    -- ── 2. Atualizar o Projeto ───────────────────────────────────
    UPDATE public.projects SET
        description = 'Bancada de simulação em escala reduzida de um diferencial eletrônico para veículos elétricos, utilizando geometria de Ackermann. O sistema é controlado por ESP32 com interface web via WebSocket, motor de passo 28BYJ-48 para direção e ponte H L298N para tração diferencial independente. Projeto concluído e validado com sucesso — o carro faz curvas suaves com diferença de velocidade proporcional ao ângulo de esterçamento.',
        status = 'concluido',
        estimated_hours = 47
    WHERE id = project_uuid;

    -- ── 3. Limpar atividades antigas (incorretas) ────────────────
    DELETE FROM public.project_activities WHERE project_id = project_uuid;

    -- Limpar hour_logs antigos associados a atividades
    DELETE FROM public.hour_logs WHERE project_id = project_uuid AND source = 'activity';

    -- ── 4. Inserir 13 atividades reais ───────────────────────────
    -- Atividade 1: Reunião de Alinhamento (todos, registro por Matheus)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, COALESCE(matheus_id, admin_id), 'Matheus',
        'Reunião de Alinhamento — ESP32 vs Arduino',
        'Primeira reunião do subgrupo. Discutimos a plataforma de controle: Arduino UNO (16MHz, 2KB RAM, 6 PWM) vs ESP32 (240MHz dual-core, 520KB RAM, PWM em qualquer pino, Wi-Fi integrado). Decisão unânime pelo ESP32 por necessidade técnica — cálculos de diferencial em tempo real + WebSocket + múltiplos PWM simultâneos são impossíveis no Arduino.',
        'reuniao', 2, CURRENT_DATE - INTERVAL '30 days', ARRAY['ESP32', 'Arduino', 'decisão']);

    -- Atividade 2: Pesquisa e Definição de Hardware (todos, registro por Misael)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, COALESCE(misael_id, admin_id), 'Misael',
        'Pesquisa e Definição de Hardware',
        'Levantamento completo dos componentes necessários: ESP32 Dev Module, L298N (ponte H 2 canais), servo motor SG90, 3× baterias Li-ion 18650 em série (11.1V), chassi kit 4WD, protoboard e jumpers. Cada componente foi justificado com base nos requisitos do sistema.',
        'pesquisa', 3, CURRENT_DATE - INTERVAL '28 days', ARRAY['componentes', 'L298N', 'baterias']);

    -- Atividade 3: Início da Montagem no Chassi 4WD (Wagner, Misael, Matheus)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, COALESCE(wagner_id, admin_id), 'Wagner',
        'Início da Montagem Física — Chassi 4WD',
        'Wagner, Misael e Matheus começaram a instalar os componentes no chassi 4WD. Definição do posicionamento da ponte H, motores DC e servo. Início do roteamento de cabos para evitar interferências. Fixação mecânica dos componentes na plataforma de acrílico.',
        'montagem', 4, CURRENT_DATE - INTERVAL '25 days', ARRAY['chassi', 'montagem', 'cabeamento']);

    -- Atividade 4: Firmware — Calibração do Servo Motor (Lucas)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, admin_id, 'Lucas',
        'Firmware — Calibração do Servo Motor',
        'Desenvolvimento do código de calibração do servo no ESP32. O código mapeia a faixa de operação real do servo (os limites angulares físicos do mecanismo de direção) e determina o ponto morto central. Valores nominais (0°-180° em PWM) raramente correspondem ao comportamento mecânico real após instalação.',
        'firmware', 3, CURRENT_DATE - INTERVAL '24 days', ARRAY['servo', 'calibração', 'PWM']);

    -- Atividade 5: Identificação do Problema de Alimentação (todos, registro por Wagner)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, COALESCE(wagner_id, admin_id), 'Wagner',
        'Identificação do Problema de Alimentação',
        'Problema crítico descoberto: as 3 baterias em série entregam 11.1V~12.6V, mas o ESP32 aceita max 5V no VIN. Aplicar 12V diretamente destruiria o microcontrolador. O servo também precisa de 5V. Discussão sobre reguladores lineares (LDO) vs chaveados (buck converter).',
        'decisao', 2, CURRENT_DATE - INTERVAL '22 days', ARRAY['alimentação', 'LM317', 'LM350T', 'problema']);

    -- Atividade 6: Solução LM317 + LM350T (Wagner, Matheus)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, COALESCE(matheus_id, admin_id), 'Matheus',
        'Implementação — Reguladores LM317 + LM350T',
        'Montagem da solução de alimentação temporária: LM317 (1.5A) configurado para 5V → ESP32, LM350T (3A) configurado para 5V → Servo motor. Separação intencional dos reguladores para isolar picos de corrente do servo. Baterias 12V vão direto para a ponte H L298N.',
        'montagem', 4, CURRENT_DATE - INTERVAL '20 days', ARRAY['LM317', 'LM350T', 'regulador', '5V']);

    -- Atividade 7: Diagnóstico — Interferência do Servo (Lucas, Misael)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, COALESCE(misael_id, admin_id), 'Misael',
        'Diagnóstico — Interferência Elétrica do Servo',
        'Problema sério identificado com o servo motor SG90: o sinal PWM causava instabilidade no ESP32. Imprecisão mecânica (ângulos nominais não correspondiam ao real). Picos de corrente sob carga afetavam todo o circuito. Lucas e Misael isolaram a causa raiz após testes sistemáticos.',
        'teste', 3, CURRENT_DATE - INTERVAL '18 days', ARRAY['servo', 'interferência', 'diagnóstico', 'PWM']);

    -- Atividade 8: Troca Servo → Motor de Passo 28BYJ-48 (Lucas + Wagner)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, admin_id, 'Lucas',
        'Troca do Servo → Motor de Passo 28BYJ-48',
        'Substituição do servo SG90 pelo motor de passo 28BYJ-48 + driver ULN2003. Vantagens: sem interferência PWM (ULN2003 é array de Darlington), precisão de 4096 passos/volta (0.1° por passo vs ~1° do servo), controle não-bloqueante implementado no firmware. Ângulo -30° a +30° mapeado para ±300 passos. Wagner fez a integração mecânica.',
        'montagem', 5, CURRENT_DATE - INTERVAL '16 days', ARRAY['motor-de-passo', '28BYJ-48', 'ULN2003', 'direção']);

    -- Atividade 9: Migração para Chassi RC (Wagner, Misael, Matheus)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, COALESCE(wagner_id, admin_id), 'Wagner',
        'Migração para Chassi de Carrinho RC',
        'Chassi kit 4WD (acrílico) abandonado — não tinha mecanismo de direção integrado. Adotamos chassi de carrinho de controle remoto que já tinha: estrutura robusta, mecanismo rack-and-pinion nas rodas dianteiras, pontos de fixação adequados. Eliminação de dificuldades mecânicas permitiu focar no controle eletrônico.',
        'montagem', 4, CURRENT_DATE - INTERVAL '14 days', ARRAY['chassi-RC', 'rack-and-pinion', 'migração']);

    -- Atividade 10: Simplificação Alimentação — LM350T único (Lucas, Matheus)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, admin_id, 'Lucas',
        'Simplificação da Alimentação — LM350T Único',
        'Com a troca servo → motor de passo, simplificamos a alimentação: removemos o LM317, ficando apenas com o LM350T (3A) configurado para 5V alimentando ESP32 + motor de passo. Análise de dissipação: η ≈ 42%, ~3.78W de calor (dissipador necessário). Para futuro: conversor buck com ~90% eficiência.',
        'montagem', 2, CURRENT_DATE - INTERVAL '13 days', ARRAY['LM350T', 'alimentação', 'dissipação']);

    -- Atividade 11: Algoritmo de Ackermann (Lucas)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, admin_id, 'Lucas',
        'Algoritmo de Ackermann — Implementação Completa',
        'Implementação da geometria de Ackermann no firmware do ESP32. Parâmetros do chassi: L=0.15m (entre eixos), d=0.13m (largura rodas). Cálculo a cada 50ms (20Hz): R = L/tan(|δ|), F_int = (R-d/2)/R, F_ext = (R+d/2)/R. Propriedade: F_int + F_ext = 2 sempre. Threshold de 0.5° para evitar divisão por zero em linha reta.',
        'firmware', 6, CURRENT_DATE - INTERVAL '10 days', ARRAY['Ackermann', 'cinemática', 'diferencial', 'algoritmo']);

    -- Atividade 12: Interface Web + WebSocket Dashboard (Lucas)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, admin_id, 'Lucas',
        'Interface Web + WebSocket — Dashboard em Tempo Real',
        'Dashboard HTML servido pelo ESP32 (rede Wi-Fi própria "DiferencialEletronico"). Controle via teclado (WASD/setas) enviado por WebSocket bidirecional. Telemetria a cada 100ms: visualização SVG do carro, barras de velocidade por motor, gauge de esterçamento, cálculo passo-a-passo do diferencial, sistema de 5 marchas com inércia.',
        'firmware', 5, CURRENT_DATE - INTERVAL '7 days', ARRAY['WebSocket', 'dashboard', 'Wi-Fi', 'interface']);

    -- Atividade 13: Validação e Testes Finais (todos)
    INSERT INTO public.project_activities (project_id, user_id, user_name, title, content, activity_type, hours_spent, activity_date, tags)
    VALUES (project_uuid, COALESCE(matheus_id, admin_id), 'Matheus',
        'Validação Final — Projeto Concluído ✅',
        'Sistema validado com sucesso! O carro anda, faz curvas, e o diferencial atua corretamente. Comprovado: algoritmo de Ackermann funciona (diferença proporcional ao ângulo), motor de passo eliminou interferência, chassi RC resolveu problemas estruturais, LM350T estável, L298N com 12V dá potência suficiente, WebSocket responsivo para controle real-time.',
        'teste', 4, CURRENT_DATE - INTERVAL '3 days', ARRAY['validação', 'teste-final', 'concluído', 'sucesso']);

    -- ── 5. Atualizar tarefas existentes para concluída ───────────
    UPDATE public.project_tasks 
    SET status = 'concluida'
    WHERE project_id = project_uuid 
      AND status != 'concluida';

    -- ── 6. Adicionar tarefas novas ───────────────────────────────
    -- Tarefas concluídas que faltavam
    INSERT INTO public.project_tasks (project_id, title, description, priority, status, task_type, estimated_hours)
    VALUES 
        (project_uuid, 'Interface Web & Dashboard WebSocket', 
         'Dashboard HTML servido pelo ESP32 com controle via WebSocket bidirecional, telemetria em tempo real e visualização SVG',
         'alta', 'concluida', 'tarefa', 5),
        (project_uuid, 'Troca Servo → Motor de Passo 28BYJ-48',
         'Substituição do servo SG90 pelo motor de passo 28BYJ-48 + ULN2003 para eliminar interferência elétrica',
         'alta', 'concluida', 'tarefa', 5),
        (project_uuid, 'Migração para Chassi RC',
         'Migração de todos os componentes do chassi 4WD genérico para chassi de carrinho RC com mecanismo de direção integrado',
         'media', 'concluida', 'tarefa', 4)
    ON CONFLICT DO NOTHING;

    -- Tarefas futuras (pendentes)
    INSERT INTO public.project_tasks (project_id, title, description, priority, status, task_type, estimated_hours)
    VALUES 
        (project_uuid, 'Encoders e Controle em Malha Fechada (PID)',
         'Adicionar encoders nas rodas para medir velocidade real e implementar controle PID. Atualmente opera em malha aberta.',
         'alta', 'pendente', 'tarefa', 8),
        (project_uuid, 'Conversor Buck (substituir LM350T)',
         'Trocar regulador linear LM350T (42% eficiência, ~4W calor) por conversor chaveado (LM2596 ou MP1584, ~90% eficiência)',
         'media', 'pendente', 'tarefa', 3)
    ON CONFLICT DO NOTHING;

    -- ── 7. Inserir hour_logs correspondentes ─────────────────────
    INSERT INTO public.hour_logs (user_id, user_name, project_id, hours, description, log_date, source, auto_estimated)
    SELECT pa.user_id, 
           COALESCE(u.name, pa.user_name, 'Membro'),
           pa.project_id, 
           pa.hours_spent, 
           'Atividade: ' || pa.title,
           pa.activity_date,
           'activity',
           false
    FROM public.project_activities pa
    LEFT JOIN public.users u ON u.id = pa.user_id
    WHERE pa.project_id = project_uuid;

    RAISE NOTICE 'Projeto "Diferencial Eletrônico" atualizado com sucesso! 13 atividades inseridas, tarefas atualizadas.';
END $$;
