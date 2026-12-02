import { describe, it, expect, beforeEach } from 'vitest';
import { useCommandPaletteStore } from '../stores/useCommandPaletteStore';

describe('useCommandPaletteStore', () => {
  beforeEach(() => {
    useCommandPaletteStore.setState({ isOpen: false });
  });

  it('começa fechada', () => {
    expect(useCommandPaletteStore.getState().isOpen).toBe(false);
  });

  it('open abre e close fecha', () => {
    useCommandPaletteStore.getState().open();
    expect(useCommandPaletteStore.getState().isOpen).toBe(true);

    useCommandPaletteStore.getState().close();
    expect(useCommandPaletteStore.getState().isOpen).toBe(false);
  });

  it('open numa paleta já aberta continua aberta', () => {
    useCommandPaletteStore.getState().open();
    useCommandPaletteStore.getState().open();
    expect(useCommandPaletteStore.getState().isOpen).toBe(true);
  });

  it('toggle alterna entre aberta e fechada (o atalho Ctrl+K)', () => {
    useCommandPaletteStore.getState().toggle();
    expect(useCommandPaletteStore.getState().isOpen).toBe(true);

    useCommandPaletteStore.getState().toggle();
    expect(useCommandPaletteStore.getState().isOpen).toBe(false);
  });
});
