-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega — Sistema de Agendamento do Laboratório e Sala (/agendamento)
-- Tabela public.lab_bookings com validação de horário/capacidade/conflito e RLS
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.lab_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol text NOT NULL UNIQUE,
  space_id text NOT NULL CHECK (
    space_id IN (
      'sala-reunioes',
      'bancada-eletronica',
      'bancada-motores',
      'estacao-simulacao',
      'sala-completa'
    )
  ),
  requester_name text NOT NULL CHECK (char_length(btrim(requester_name)) >= 3),
  requester_email text NOT NULL CHECK (char_length(btrim(requester_email)) >= 5),
  area text NOT NULL CHECK (
    area IN (
      'Baterias e Eletrônica',
      'Motores e Controle',
      'Gestão e Negócios',
      'Pesquisa / TCC UFMT',
      'Extensão / Visita Externa'
    )
  ),
  booking_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  participants integer NOT NULL CHECK (participants >= 1 AND participants <= 19),
  purpose text NOT NULL CHECK (char_length(btrim(purpose)) >= 8),
  rules_accepted boolean NOT NULL DEFAULT true CHECK (rules_accepted = true),
  status text NOT NULL DEFAULT 'confirmado' CHECK (status IN ('confirmado', 'cancelado')),
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  visitor_token text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lab_bookings_operating_window_chk CHECK (
    start_time >= TIME '07:30'
    AND end_time <= TIME '22:00'
    AND end_time >= start_time + INTERVAL '30 minutes'
  ),
  CONSTRAINT lab_bookings_space_capacity_chk CHECK (
    (space_id = 'sala-reunioes' AND participants <= 12)
    OR (space_id = 'bancada-eletronica' AND participants <= 4)
    OR (space_id = 'bancada-motores' AND participants <= 4)
    OR (space_id = 'estacao-simulacao' AND participants <= 3)
    OR (space_id = 'sala-completa' AND participants <= 19)
  )
);

-- Índices para busca rápida por data/espaço e chave estrangeira
CREATE INDEX IF NOT EXISTS idx_lab_bookings_date_space
  ON public.lab_bookings (booking_date, space_id);

CREATE INDEX IF NOT EXISTS idx_lab_bookings_active_date_space
  ON public.lab_bookings (booking_date, space_id, start_time, end_time)
  WHERE status = 'confirmado';

CREATE INDEX IF NOT EXISTS idx_lab_bookings_created_by
  ON public.lab_bookings (created_by);

-- Gatilho de integridade temporal (impede sobreposição no mesmo espaço ou com sala-completa)
CREATE OR REPLACE FUNCTION public.guard_lab_booking_conflicts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  conflicting_protocol text;
BEGIN
  NEW.updated_at := now();

  IF NEW.status = 'confirmado' THEN
    SELECT b.protocol
      INTO conflicting_protocol
      FROM public.lab_bookings b
     WHERE b.id <> NEW.id
       AND b.status = 'confirmado'
       AND b.booking_date = NEW.booking_date
       AND (
         b.space_id = NEW.space_id
         OR b.space_id = 'sala-completa'
         OR NEW.space_id = 'sala-completa'
       )
       AND NEW.start_time < b.end_time
       AND NEW.end_time > b.start_time
     LIMIT 1;

    IF conflicting_protocol IS NOT NULL THEN
      RAISE EXCEPTION 'Conflito de horário com a reserva confirmada %.', conflicting_protocol
        USING ERRCODE = '23P01';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_lab_booking_conflicts ON public.lab_bookings;
CREATE TRIGGER trg_guard_lab_booking_conflicts
  BEFORE INSERT OR UPDATE ON public.lab_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_lab_booking_conflicts();

-- Habilitar RLS e conceder acesso via Data API apenas sob políticas explícitas
ALTER TABLE public.lab_bookings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lab_bookings TO authenticated;

DROP POLICY IF EXISTS "lab_bookings: autenticados podem ler" ON public.lab_bookings;
DROP POLICY IF EXISTS "lab_bookings: autenticados criam propria reserva" ON public.lab_bookings;
DROP POLICY IF EXISTS "lab_bookings: autor ou gestao atualiza" ON public.lab_bookings;
DROP POLICY IF EXISTS "lab_bookings: autor ou admin exclui" ON public.lab_bookings;

CREATE POLICY "lab_bookings: autenticados podem ler"
  ON public.lab_bookings
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) IS NOT NULL);

CREATE POLICY "lab_bookings: autenticados criam propria reserva"
  ON public.lab_bookings
  FOR INSERT
  TO authenticated
  WITH CHECK (created_by = (select auth.uid()));

CREATE POLICY "lab_bookings: autor ou gestao atualiza"
  ON public.lab_bookings
  FOR UPDATE
  TO authenticated
  USING (
    created_by = (select auth.uid())
    OR public.get_my_role() IN ('admin', 'developer', 'secretario', 'professora')
  )
  WITH CHECK (
    created_by = (select auth.uid())
    OR public.get_my_role() IN ('admin', 'developer', 'secretario', 'professora')
  );

CREATE POLICY "lab_bookings: autor ou admin exclui"
  ON public.lab_bookings
  FOR DELETE
  TO authenticated
  USING (
    created_by = (select auth.uid())
    OR public.get_my_role() IN ('admin', 'developer')
  );
