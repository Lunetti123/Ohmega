import { useState } from 'react';
import { logAudit } from '../../lib/audit';
import { errorText } from '../../lib/db';
import type { ToastType } from '../../components/Toast';
import { addEventMembers, deleteEventMembers, updateEvent } from './api';
import { EMPTY_EVENT_FORM } from './eventos';
import type { EventoAgenda, EventoForm, EventoNaTela, MembroEvento, UsuarioAgenda } from './types';
import {
  buildEventFields,
  findRealEvent,
  formFromEvent,
  getEventMembers,
  toggleAllMembers,
  toggleMember,
} from './view';

interface Params {
  rawEvents: EventoAgenda[];
  allMembers: UsuarioAgenda[];
  eventMembers: Record<string, MembroEvento[]>;
  addToast: (message: string, type?: ToastType) => void;
  reload: () => void;
  /** Roda quando o modal de edição abre (a tela fecha o modal de detalhes). */
  onOpen: () => void;
}

/** O modal de editar evento: abre com os dados dele e das pessoas marcadas, e grava as mudanças. */
export function useEditarEvento({
  rawEvents,
  allMembers,
  eventMembers,
  addToast,
  reload,
  onOpen,
}: Params) {
  const [editEv, setEditEv] = useState<EventoAgenda | null>(null);
  const [editForm, setEditForm] = useState<EventoForm>({ ...EMPTY_EVENT_FORM });
  const [showEditEmoji, setShowEditEmoji] = useState(false);
  const [showEditColor, setShowEditColor] = useState(false);
  const [editSaving, setEditSaving] = useState(false);

  const openEdit = (ev: EventoNaTela<EventoAgenda>) => {
    const real = findRealEvent(ev, rawEvents);
    const members = getEventMembers(eventMembers, real.id);
    setEditForm(
      formFromEvent(
        real,
        members.map(m => m.user_id),
      ),
    );
    setEditEv(real);
    onOpen();
  };

  const close = () => {
    setEditEv(null);
    setShowEditEmoji(false);
    setShowEditColor(false);
  };

  const handleEdit = async () => {
    if (!editEv || !editForm.title || !editForm.event_date) return;
    setEditSaving(true);
    try {
      const real = editEv.id;
      await updateEvent(real, buildEventFields(editForm));
      // atualizar membros
      await deleteEventMembers(real);
      if (editForm.selectedMembers.length > 0) {
        await addEventMembers(real, editForm.selectedMembers);
      }
      await logAudit('Editou evento', 'Evento: ' + editForm.title, 'event', real);
      setEditEv(null);
      addToast('Circuito atualizado! ✏️');
      reload();
    } catch (e) {
      addToast('🔌 Resistência encontrada! ' + errorText(e), 'error');
    } finally {
      setEditSaving(false);
    }
  };

  return {
    editEv,
    form: editForm,
    setForm: setEditForm,
    saving: editSaving,
    showEmoji: showEditEmoji,
    setShowEmoji: setShowEditEmoji,
    showColor: showEditColor,
    setShowColor: setShowEditColor,
    openEdit,
    close,
    toggleMember: (uid: string) =>
      setEditForm(p => ({ ...p, selectedMembers: toggleMember(p.selectedMembers, uid) })),
    toggleAll: () =>
      setEditForm(p => ({
        ...p,
        selectedMembers: toggleAllMembers(
          p.selectedMembers,
          allMembers.map(m => m.id),
        ),
      })),
    handleEdit,
  };
}
