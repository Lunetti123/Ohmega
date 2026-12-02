import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types';

interface ProfileStore {
  profile: Profile | null;
  loading: boolean;
  /** Define o perfil diretamente no store. */
  setProfile: (profile: Profile | null) => void;
  /** Carrega o perfil do usuário autenticado. Retorna null se não logado. */
  loadProfile: () => Promise<Profile | null>;
  /** Atualiza campos do perfil localmente (após salvar no banco). */
  updateProfile: (changes: Partial<Profile>) => void;
  /** Limpa o perfil (logout). */
  clearProfile: () => void;
}

export const useProfileStore = create<ProfileStore>((set, get) => ({
  profile: null,
  loading: false,

  setProfile: (profile) => set({ profile }),

  loadProfile: async () => {
    if (get().profile) return get().profile;
    set({ loading: true });

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      set({ loading: false });
      return null;
    }

    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle();

    if (!data) {
      set({ loading: false });
      return null;
    }

    const profile = { ...(data as Profile) };
    if (!profile.name || profile.name === 'Usuário Sem Nome') {
      profile.name = session.user.email?.split('@')[0] ?? 'Membro';
    }

    set({ profile, loading: false });
    return profile;
  },

  updateProfile: (changes) =>
    set((state) => ({
      profile: state.profile ? { ...state.profile, ...changes } : null,
    })),

  clearProfile: () => set({ profile: null }),
}));
