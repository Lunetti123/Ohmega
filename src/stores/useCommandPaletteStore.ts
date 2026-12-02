import { create } from 'zustand';

interface CommandPaletteStore {
  /** A paleta de comandos (Ctrl+K) está aberta. */
  isOpen: boolean;
  open: () => void;
  close: () => void;
  /** Abre se estiver fechada e fecha se estiver aberta (o atalho Ctrl+K). */
  toggle: () => void;
}

/**
 * Estado da paleta de comandos. O atalho (App), o botão da Sidebar e a própria paleta usam este
 * store, em vez de um KeyboardEvent disparado à mão.
 */
export const useCommandPaletteStore = create<CommandPaletteStore>(set => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: () => set(state => ({ isOpen: !state.isOpen })),
}));
