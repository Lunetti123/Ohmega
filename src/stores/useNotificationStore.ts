import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { LATEST_CHANGELOG_ID } from '../data/changelog';

interface NotificationStore {
  /** Número de comunicados não lidos */
  unreadComunicados: number;
  /** Número de atualizações não vistas no changelog */
  unseenUpdates: number;
  /** Carrega contagem de comunicados não lidos para um usuário */
  loadUnreadComunicados: (_userId: string, lastSeen: string | null) => Promise<void>;
  /** Recalcula badge de atualizações a partir do localStorage */
  refreshUpdatesBadge: () => void;
  /** Marca comunicados como lidos */
  markComunicadosRead: (_userId: string) => void;
  /** Marca atualizações como vistas */
  markUpdatesRead: () => void;
}

export const useNotificationStore = create<NotificationStore>((set) => ({
  unreadComunicados: 0,
  unseenUpdates: 0,

  loadUnreadComunicados: async (_userId, lastSeen) => {
    let query = supabase
      .from('comunicados')
      .select('id', { count: 'exact', head: true });

    if (lastSeen) {
      query = query.gt('created_at', lastSeen);
    }

    const { count } = await query;
    set({ unreadComunicados: count ?? 0 });
  },

  refreshUpdatesBadge: () => {
    const lastSeen = Number(localStorage.getItem('atualizacoes_last_seen') ?? 0);
    const unseen = LATEST_CHANGELOG_ID > lastSeen ? LATEST_CHANGELOG_ID - lastSeen : 0;
    set({ unseenUpdates: unseen });
  },

  markComunicadosRead: (_userId) => {
    localStorage.setItem('comunicados_last_seen', new Date().toISOString());
    set({ unreadComunicados: 0 });
  },

  markUpdatesRead: () => {
    localStorage.setItem('atualizacoes_last_seen', String(LATEST_CHANGELOG_ID));
    set({ unseenUpdates: 0 });
  },
}));
