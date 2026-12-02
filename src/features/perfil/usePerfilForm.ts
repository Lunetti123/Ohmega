import { useState, type ChangeEvent, type FormEvent } from 'react';
import { logAudit } from '../../lib/audit';
import { errorText } from '../../lib/db';
import { useProfileStore } from '../../stores/useProfileStore';
import type { Profile } from '../../types';
import { updatePerfil, uploadAvatar } from './api';
import { buildProfileUpdate, validateAvatarFile } from './view';

/**
 * O formulário de dados pessoais: nome, data de entrada e foto. `isDirty` diz se há mudança ainda
 * não salva e `discard` volta ao último valor salvo.
 */
export function usePerfilForm(profile: Profile) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Campos editáveis (começam com os dados do perfil)
  const [name, setName] = useState(profile.name);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || '');
  const [joinedProjectAt, setJoinedProjectAt] = useState(profile.joined_project_at || '');

  const [originalName, setOriginalName] = useState(profile.name);
  const [originalJoined, setOriginalJoined] = useState(profile.joined_project_at || '');
  const isDirty = name !== originalName || joinedProjectAt !== originalJoined;

  const discard = () => {
    setName(originalName);
    setJoinedProjectAt(originalJoined);
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const invalid = validateAvatarFile(file);
    if (invalid) {
      setIsError(true);
      setMessage(invalid);
      return;
    }

    setUploadingAvatar(true);
    setMessage('');
    setIsError(false);

    try {
      const { publicUrl, error: uploadError } = await uploadAvatar(file, profile.id);
      if (uploadError) throw uploadError;

      setAvatarUrl(publicUrl ?? '');
      setIsError(false);
      await logAudit('Fez upload de avatar', 'Nova foto de perfil', 'user', profile.id);
      setMessage('Foto carregada! Não esqueça de clicar em "Salvar" lá embaixo. 😉');
    } catch (err) {
      console.error('Upload error:', err);
      setIsError(true);
      setMessage('Erro ao fazer upload: ' + errorText(err));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setIsError(false);

    try {
      const updateData = buildProfileUpdate(name, avatarUrl, joinedProjectAt);

      const { error } = await updatePerfil(profile.id, updateData);

      if (error) throw error;
      useProfileStore.getState().updateProfile(updateData);
      setOriginalName(name);
      setOriginalJoined(joinedProjectAt);
      setIsError(false);
      setMessage('Perfil atualizado com sucesso! Você tá mais bonito(a) agora. ✨');
      await logAudit('Atualizou perfil', `Nome: ${name}`, 'user', profile.id);
    } catch (err) {
      console.error('Save error:', err);
      setIsError(true);
      setMessage('Erro ao salvar: ' + errorText(err) + '. Roda o SQL de correção no Supabase!');
    } finally {
      setSaving(false);
    }
  };

  return {
    name,
    setName,
    avatarUrl,
    joinedProjectAt,
    setJoinedProjectAt,
    isDirty,
    discard,
    saving,
    message,
    isError,
    uploadingAvatar,
    handleAvatarUpload,
    handleSave,
  };
}
