-- =========================================================================
-- SCRIPT PARA CORRIGIR PERMISSÕES DO BUCKET (RLS) - PROJECT-FILES/INVENTORY
-- Executar no SQL Editor do Supabase
-- =========================================================================

-- Permite que usuários autenticados façam INSERT de imagens no bucket 'project-files'
CREATE POLICY "Permitir uploap para autenticados em project-files" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'project-files');

-- Permite que qualquer um (se o bucket for público) veja os arquivos
CREATE POLICY "Permitir visualizar imagens project-files" 
ON storage.objects FOR SELECT 
TO public 
USING (bucket_id = 'project-files');

-- Permite que usuários alterem suas próprias fotos
CREATE POLICY "Permitir modificar arquivos" 
ON storage.objects FOR UPDATE
TO authenticated 
USING (bucket_id = 'project-files' AND auth.uid() = owner);

-- Permite deleção de arquivos próprios
CREATE POLICY "Permitir deletar arquivos" 
ON storage.objects FOR DELETE
TO authenticated 
USING (bucket_id = 'project-files' AND auth.uid() = owner);
