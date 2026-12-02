import { useState } from 'react';
import { useKeyPress } from '../../hooks/useKeyPress';
import { usePersistentState } from '../../hooks/usePersistentState';
import { logAudit } from '../../lib/audit';
import { errorText } from '../../lib/db';
import { isEmailConfigured, sendComunicadoEmail } from '../../lib/email';
import { canManageAnnouncements } from '../../lib/permissions';
import { comunicadoSchema, getFirstZodError, type ComunicadoForm } from '../../lib/schemas';
import type { ToastType } from '../../components/Toast';
import type { Profile } from '../../types';
import {
  createComunicado,
  deleteComunicado,
  listEmailRecipients,
  setComunicadoPinned,
} from './api';
import type { Comunicado } from './types';

interface Params {
  profile: Profile;
  addToast: (message: string, type?: ToastType) => void;
  reload: () => void;
}

const FORM_INITIAL: ComunicadoForm = { title: '', body: '', type: 'info', is_pinned: false };

/** Publicar, apagar e fixar comunicados, com o formulário (o rascunho fica salvo no navegador). */
export function useAcoesComunicados({ profile, addToast, reload }: Params) {
  const canManage = canManageAnnouncements(profile.role);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  useKeyPress('Escape', () => setShowModal(false), showModal);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [form, setForm, clearFormDraft] = usePersistentState('comunicado_rascunho', FORM_INITIAL);

  const handleCreate = async () => {
    const validationError = getFirstZodError(comunicadoSchema, form);
    if (validationError) {
      addToast(validationError);
      return;
    }
    setSaving(true);
    try {
      const { error } = await createComunicado({
        title: form.title,
        body: form.body || null,
        type: form.type,
        is_pinned: form.is_pinned && canManage,
        created_by: profile.id,
        created_by_name: profile.name,
      });
      if (error) throw error;
      await logAudit('Criou comunicado', 'Título: ' + form.title, 'announcement');

      // Enviar email para membros com notif_email ativado
      if (isEmailConfigured()) {
        const { data: notifUsers } = await listEmailRecipients(profile.id);

        if (notifUsers) {
          for (const u of notifUsers) {
            if (u.email) {
              sendComunicadoEmail(u.email, u.name || 'Membro', form.title, form.body, profile.name);
            }
          }
        }
      }

      setShowModal(false);
      clearFormDraft();
      addToast('Sinal transmitido! 📢');
    } catch (e) {
      addToast('🔥 Fusível queimado! ' + errorText(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDel) return;
    await deleteComunicado(confirmDel);
    await logAudit('Apagou comunicado', 'ID: ' + confirmDel, 'announcement', confirmDel);
    setConfirmDel(null);
    addToast('Comunicado removido.', 'warning');
  };

  const togglePin = async (item: Comunicado) => {
    await setComunicadoPinned(item.id, !item.is_pinned);
    addToast(item.is_pinned ? 'Comunicado desafixado.' : 'Comunicado fixado no topo! 📌');
    reload();
  };

  return {
    showModal,
    setShowModal,
    saving,
    confirmDel,
    setConfirmDel,
    form,
    setForm,
    handleCreate,
    handleDelete,
    togglePin,
  };
}
