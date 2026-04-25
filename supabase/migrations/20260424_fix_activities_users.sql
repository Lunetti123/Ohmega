-- ==========================================
-- SCRIPT DE CORREÇÃO: PROJETO DIFERENCIAL (ATIVIDADES)
-- Executar no SQL Editor do Supabase
-- Este script pega as atividades já cadastradas que estavam com o admin_id
-- e as distribui para Misael, Matheus e Wagner para refletir o trabalho da equipe.
-- ==========================================

DO $$
DECLARE
    admin_id UUID;
    misael_id UUID;
    matheus_id UUID;
    wagner_id UUID;
    project_uuid UUID;
BEGIN
    -- 1. Pega os IDs dos usuários e do projeto
    SELECT id INTO admin_id FROM auth.users WHERE email = 'lucascites2@gmail.com' LIMIT 1;
    SELECT id INTO misael_id FROM auth.users WHERE email = 'misaelfrf@gmail.com' LIMIT 1;
    SELECT id INTO matheus_id FROM auth.users WHERE email = 'ttu.dourado@gmail.com' LIMIT 1;
    SELECT id INTO wagner_id FROM auth.users WHERE email = 'wagnerahnert22@gmail.com' LIMIT 1;
    
    SELECT id INTO project_uuid FROM public.projects WHERE title = 'Diferencial Eletrônico' LIMIT 1;

    -- Fallback se administrador falhar na auth.users (caso o ambiente de dev local seja diferente)
    IF admin_id IS NULL THEN
        SELECT id INTO admin_id FROM public.users WHERE role = 'admin' LIMIT 1;
    END IF;

    -- 2. Redistribuir atividades
    IF project_uuid IS NOT NULL THEN
        -- Reunião de Alinhamento -> Matheus
        IF matheus_id IS NOT NULL THEN
            UPDATE public.project_activities 
            SET user_id = matheus_id 
            WHERE project_id = project_uuid 
              AND title = 'Reunião de Alinhamento e Troca do Arduino';
        END IF;

        -- Início do Firmware -> Misael
        IF misael_id IS NOT NULL THEN
            UPDATE public.project_activities 
            SET user_id = misael_id 
            WHERE project_id = project_uuid 
              AND title = 'Início do Firmware & Calibração do Servo';
        END IF;

        -- Gambi... Solução Temporária com LDO -> Wagner
        IF wagner_id IS NOT NULL THEN
            UPDATE public.project_activities 
            SET user_id = wagner_id 
            WHERE project_id = project_uuid 
              AND title = 'Gambi... Solução Temporária com LDO';
        END IF;
    END IF;

    -- 3. Atualizar hour_logs que também possam estar no nome do admin
    -- Se eles tiverem sido gerados, para manter a consistência, atrelamos as horas ao usuário atualizado.
    IF project_uuid IS NOT NULL THEN
        UPDATE public.hour_logs hl
        SET user_id = pa.user_id,
            user_name = (SELECT name FROM public.users WHERE id = pa.user_id)
        FROM public.project_activities pa
        WHERE hl.project_id = pa.project_id 
          AND hl.description = 'Atividade: ' || pa.title
          AND hl.project_id = project_uuid;
    END IF;
END $$;
