import { create } from 'zustand';
import { supabase } from '../lib/supabase';

interface Profile {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url?: string;
  [key: string]: any;
}

interface ProfileStore {
  profile: Profile | null;
  loading: boolean;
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

  loadProfile: async () => {
    // Evita recarregar se já temos o perfil
    if (get().profile) return get().profile;
    set({ loading: true });

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { set({ loading: false }); return null; }

    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (!data) { set({ loading: false }); return null; }

    // Fallback de nome
    if (!data.name || data.name === 'Usuário Sem Nome') {
      data.name = session.user.email?.split('@')[0] ?? 'Usuário';
    }

    set({ profile: data as Profile, loading: false });
    return data as Profile;
  },

  updateProfile: (changes) =>
    set(state => ({
      profile: state.profile ? { ...state.profile, ...changes } : null,
    })),

  clearProfile: () => set({ profile: null }),
}));
