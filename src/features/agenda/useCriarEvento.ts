import { useState } from 'react';
import { useKeyPress } from '../../hooks/useKeyPress';
import { usePersistentState } from '../../hooks/usePersistentState';
import { logAudit } from '../../lib/audit';
import { errorText } from '../../lib/db';
import { eventoSchema, getFirstZodError } from '../../lib/schemas';
import type { ToastType } from '../../components/Toast';
import type { Profile } from '../../types';
import { addEventMembers, createEvent } from './api';
import { EMPTY_EVENT_FORM } from './eventos';
import type { UsuarioAgenda } from './types';
import { buildEventFields, toggleAllMembers, toggleMember } from './view';

interface Params {
  profile: Profile;
  allMembers: UsuarioAgenda[];
  addToast: (message: string, type?: ToastType) => void;
  reload: () => void;
}

/** O modal de criar evento: o formulário (com rascunho salvo no navegador) e o envio. */
export function useCriarEvento({ profile, allMembers, addToast, reload }: Params) {
  const [showModal, setShowModal] = useState(false);
  useKeyPress('Escape', () => setShowModal(false), showModal);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showColor, setShowColor] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nf, setNf, clearNfDraft] = usePersistentState('agenda_evento_rascunho', EMPTY_EVENT_FORM);

  /** Abre o modal com um formulário em branco, já com a data. */
  const openNew = (date: string) => {
    setShowModal(true);
    setNf({ ...EMPTY_EVENT_FORM, event_date: date });
  };

  const close = () => {
    setShowModal(false);
    setShowEmoji(false);
    setShowColor(false);
  };

  const handleCreate = async () => {
    const validationError = getFirstZodError(eventoSchema, nf);
    if (validationError) {
      addToast(validationError);
      return;
    }
    setSaving(true);
    try {
      const { data: ev, error } = await createEvent({
        ...buildEventFields(nf),
        created_by: profile.id,
        created_by_name: profile.name,
      });
      if (error) throw error;
      if (nf.selectedMembers.length > 0 && ev) {
        await addEventMembers(ev.id, nf.selectedMembers);
      }
      await logAudit('Criou evento', 'Evento: ' + nf.title, 'event', ev?.id);
      setShowModal(false);
      clearNfDraft();
      addToast('Evento energizado! 📅');
      reload();
    } catch (e) {
      addToast('⚡ Curto-circuito! ' + errorText(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  return {
    showModal,
    form: nf,
    setForm: setNf,
    saving,
    showEmoji,
    setShowEmoji,
    showColor,
    setShowColor,
    openNew,
    close,
    toggleMember: (uid: string) =>
      setNf(p => ({ ...p, selectedMembers: toggleMember(p.selectedMembers, uid) })),
    toggleAll: () =>
      setNf(p => ({
        ...p,
        selectedMembers: toggleAllMembers(
          p.selectedMembers,
          allMembers.map(m => m.id),
        ),
      })),
    handleCreate,
  };
}
