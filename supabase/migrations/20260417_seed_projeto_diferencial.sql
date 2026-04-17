-- ==========================================
-- SCRIPT DE POPULAÇÃO: PROJETO DIFERENCIAL
-- Executar no SQL Editor do Supabase
-- ==========================================

DO $$
DECLARE
    admin_id UUID;
    project_uuid UUID;
BEGIN
    -- 1. Pega o ID do seu usuário (usando o e-mail cadastrado)
    SELECT id INTO admin_id FROM auth.users WHERE email = 'lucascites2@gmail.com' LIMIT 1;
    
    -- Se não encontrar por e-mail, pega o primeiro admin disponível
    IF admin_id IS NULL THEN
        SELECT id INTO admin_id FROM public.users WHERE role = 'admin' LIMIT 1;
    END IF;

    -- 2. Insere o Projeto (se não existir)
    INSERT INTO public.projects (title, description, type, status, created_by)
    VALUES (
        'Diferencial Eletrônico', 
        'Desenvolvimento de bancada de simulação de um diferencial eletrônico para veículos elétricos.',
        'hardware',
        'andamento',
        admin_id
    )
    ON CONFLICT DO NOTHING
    RETURNING id INTO project_uuid;

    -- Se já existia, pega o ID
    IF project_uuid IS NULL THEN
        SELECT id INTO project_uuid FROM public.projects WHERE title = 'Diferencial Eletrônico' LIMIT 1;
    END IF;

    -- 3. Inserir Membros Cadastrados
    -- O Lucas será líder
    INSERT INTO public.project_members (project_id, user_id, role)
    VALUES (project_uuid, admin_id, 'lider')
    ON CONFLICT DO NOTHING;

    -- 4. Inserir Tarefas Baseadas no Markdown
    INSERT INTO public.project_tasks (project_id, title, description, priority, status, task_type)
    VALUES 
        (project_uuid, 'Bancada e Montagem', 'Integrar motores, ponte H e servo no chassi', 'alta', 'andamento', 'tarefa'),
        (project_uuid, 'Calibração do Servo', 'Mapear faixa de operação do servo e neutro', 'alta', 'concluida', 'tarefa'),
        (project_uuid, 'Alimentação Temporária', 'Ajustar LM317 (ESP32) e LM350T (Servo)', 'media', 'concluida', 'tarefa'),
        (project_uuid, 'Algoritmo de Cinemática', 'Implementar PWM calculado para a ponte H baseado no servo', 'alta', 'pendente', 'tarefa')
    ON CONFLICT DO NOTHING;

    -- 5. Inserir a Ata/Timeline detalhada como projeto de atividade
    INSERT INTO public.project_activities (project_id, user_id, title, description, activity_type, hours_spent, activity_date)
    VALUES 
        (project_uuid, admin_id, 'Reunião de Alinhamento e Troca do Arduino', 
         'Discutimos e decidimos utilizar o **ESP32** no lugar do Arduino UNO devido à necessidade de mais canais de PWM, dual-core, e suporte nativo à wifi.\n\nFicou claro que o ESP32 a 240mhz será mil vezes melhor para o processamento de esterçamento!', 
         'reuniao', 2, CURRENT_DATE - INTERVAL '10 days'),
         
        (project_uuid, admin_id, 'Levantamento de Hardware', 
         'A equipe confirmou o uso de:\n- ESP32\n- L298N (Ponte H para os DC)\n- 2 Motores DC e 1 Servo Mecânico\n- 3x Baterias 18650\n- Chassi 4WD', 
         'montagem', 3, CURRENT_DATE - INTERVAL '8 days'),

        (project_uuid, admin_id, 'Início do Firmware & Calibração do Servo', 
         'Foi iniciado o firmware (lógica do esterçamento). Criamos um código em C++ rodando no ESP para encontrar o PMS/Ponto Morto do Servo Motor e calibrar \pm 45°.\nProblema de tensão detectado ao alimentar o conjunto...', 
         'firmware', 5, CURRENT_DATE - INTERVAL '5 days'),

        (project_uuid, admin_id, 'Gambi... Solução Temporária com LDO', 
         'Fizemos um divisor de águas: \nAs três baterias fornecem 11.1V. Colocamos o LM317 operando para empurrar 5V aos 1.5A em direção ao ESP32, e o LM350T (3A) para empurrar pro Servo. Dissipa calor? Sim. Resolve a princípio? Definitivamente.', 
         'montagem', 4, CURRENT_DATE - INTERVAL '2 days')
    ON CONFLICT DO NOTHING;

END $$;
