import { useState } from 'react';
import { logAudit } from '../../lib/audit';
import type { ToastType } from '../../components/Toast';
import type { Profile } from '../../types';
import { deleteEvent, updateEventMember, updateEventStatus } from './api';
import { getRealEventId } from './eventos';
import type { EventoAgenda, EventoNaTela, MembroEvento } from './types';

interface Params {
  profile: Profile;
  eventMembers: Record<string, MembroEvento[]>;
  addToast: (message: string, type?: ToastType) => void;
  reload: () => void;
}

/**
 * O modal de detalhes de um evento e o que se faz nele: mudar o status, concluir a parte de quem
 * está logado e apagar (com confirmação, que apaga o evento e todas as repetições).
 */
export function useDetalheEvento({ profile, eventMembers, addToast, reload }: Params) {
  const [viewEv, setViewEv] = useState<EventoNaTela<EventoAgenda> | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  /** Pede a confirmação para apagar. Numa repetição, o que se apaga é o evento original. */
  const requestDelete = (evId: string) => {
    setConfirmDelete(getRealEventId(evId));
  };

  const confirmDeleteAction = async () => {
    if (!confirmDelete) return;
    await deleteEvent(confirmDelete);
    await logAudit('Apagou evento', 'ID: ' + confirmDelete, 'event', confirmDelete);
    setConfirmDelete(null);
    setViewEv(null);
    addToast('Descarregado com segurança. ⚡', 'warning');
    reload();
  };

  const handleComplete = async (evId: string) => {
    const real = getRealEventId(evId);
    const existing = (eventMembers[real] ?? []).find(m => m.user_id === profile.id);
    if (!existing) return;
    await updateEventMember(existing.id, {
      completed: !existing.completed,
      completed_at: !existing.completed ? new Date().toISOString() : null,
      completed_by_name: profile.name,
    });
    await logAudit(
      existing.completed ? 'Desmarcou conclusão' : 'Marcou como concluído',
      'Evento ID: ' + real,
      'event',
      real,
    );
    addToast(existing.completed ? 'Marcação removida.' : 'Marcado como concluído! ✅');
    reload();
    if (viewEv) setViewEv({ ...viewEv });
  };

  const handleStatusChange = async (evId: string, newStatus: string) => {
    const real = getRealEventId(evId);
    await updateEventStatus(real, newStatus);
    await logAudit('Alterou status', 'Novo status: ' + newStatus, 'event', real);
    addToast('Status atualizado.');
    reload();
    if (viewEv) setViewEv({ ...viewEv, status: newStatus });
  };

  return {
    viewEv,
    setViewEv,
    confirmDelete,
    setConfirmDelete,
    requestDelete,
    confirmDeleteAction,
    handleComplete,
    handleStatusChange,
  };
}
