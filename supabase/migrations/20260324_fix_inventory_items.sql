-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega v3.2 — Migration: Corrigir tabela inventory_items
-- 
-- O frontend espera as colunas: description, quantity, state, created_by
-- Mas a tabela atual tem: category, total_quantity, available_quantity
--
-- Esta migration adiciona as colunas faltantes e cria as policies de RLS.
-- ═══════════════════════════════════════════════════════════════════════════════

-- 1. Adicionar colunas faltantes (se não existirem)
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS quantity int4 DEFAULT 0;
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS state text DEFAULT 'disponivel';
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id);
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS updated_at timestamptz;

-- 2. Migrar dados existentes (se houver dados nas colunas antigas)
UPDATE public.inventory_items 
SET quantity = COALESCE(total_quantity, 0)
WHERE quantity IS NULL OR quantity = 0;

-- 3. Habilitar RLS (se não estiver habilitado)
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;

-- 4. Remover policies antigas (se existirem) e recriar
DROP POLICY IF EXISTS "Todos podem ver itens do inventário" ON public.inventory_items;
DROP POLICY IF EXISTS "Usuários autenticados podem adicionar itens" ON public.inventory_items;
DROP POLICY IF EXISTS "Usuários autenticados podem editar itens" ON public.inventory_items;
DROP POLICY IF EXISTS "Usuários autenticados podem remover itens" ON public.inventory_items;

-- SELECT: qualquer usuário autenticado pode ver todos os itens
CREATE POLICY "Todos podem ver itens do inventário"
  ON public.inventory_items
  FOR SELECT
  TO authenticated
  USING (true);

-- INSERT: qualquer usuário autenticado pode adicionar itens
CREATE POLICY "Usuários autenticados podem adicionar itens"
  ON public.inventory_items
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- UPDATE: qualquer usuário autenticado pode editar itens
CREATE POLICY "Usuários autenticados podem editar itens"
  ON public.inventory_items
  FOR UPDATE
  TO authenticated
  USING (true);

-- DELETE: qualquer usuário autenticado pode remover itens
CREATE POLICY "Usuários autenticados podem remover itens"
  ON public.inventory_items
  FOR DELETE
  TO authenticated
  USING (true);
