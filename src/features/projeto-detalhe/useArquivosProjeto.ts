import { useState, type ChangeEvent } from 'react';
import type { ToastType } from '../../components/Toast';
import { errorText } from '../../lib/db';
import { createFileRecord, deleteFileRecord, uploadProjectFile } from './api';
import { fileExtension, uploadPath } from './view';

interface Params {
  id: string;
  profile: { id: string; name: string };
  addToast: (message: string, type?: ToastType) => void;
  reload: () => Promise<void>;
}

/** Os arquivos do projeto: enviar (para o bucket e para a tabela) e apagar. */
export function useArquivosProjeto({ id, profile, addToast, reload }: Params) {
  const [uploadingFile, setUploadingFile] = useState(false);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const { url, error } = await uploadProjectFile(uploadPath(id, Date.now(), file.name), file);
      if (error) throw error;
      await createFileRecord({
        project_id: id,
        name: file.name,
        file_url: url,
        file_type: fileExtension(file.name),
        uploaded_by: profile.id,
        uploaded_by_name: profile.name,
      });
      addToast('Arquivo enviado! 📎');
      reload();
    } catch (err) {
      addToast('🔥 Fusível queimado! ' + errorText(err), 'error');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const deleteFile = async (fileId: string) => {
    await deleteFileRecord(fileId);
    addToast('Arquivo removido.', 'warning');
    reload();
  };

  return { uploadingFile, handleFileUpload, deleteFile };
}
