import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockFrom, mockUpdate, mockEq, mockSelect } = vi.hoisted(() => {
  const mockSelect = vi.fn();
  const mockEq = vi.fn(() => ({ select: mockSelect }));
  const mockUpdate = vi.fn(() => ({ eq: mockEq }));
  const mockFrom = vi.fn(() => ({ update: mockUpdate }));
  return { mockFrom, mockUpdate, mockEq, mockSelect };
});

vi.mock('../lib/supabase', () => ({
  supabase: { from: mockFrom },
}));

import { changeUserRole } from '../features/membros/api';

describe('changeUserRole', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('grava o cargo na linha certa e confirma quando o banco devolve a linha', async () => {
    mockSelect.mockResolvedValue({ data: [{ id: 'u1' }], error: null });

    const result = await changeUserRole('u1', 'member');

    expect(result).toEqual({ ok: true });
    expect(mockFrom).toHaveBeenCalledWith('users');
    expect(mockUpdate).toHaveBeenCalledWith({ role: 'member' });
    expect(mockEq).toHaveBeenCalledWith('id', 'u1');
    expect(mockSelect).toHaveBeenCalledWith('id');
  });

  it('repassa a mensagem do gatilho quando o banco recusa (42501)', async () => {
    mockSelect.mockResolvedValue({
      data: null,
      error: { code: '42501', message: 'Secretário não pode alterar cargos de liderança.' },
    });

    const result = await changeUserRole('u1', 'professora');

    expect(result).toEqual({
      ok: false,
      kind: 'denied',
      message: 'Secretário não pode alterar cargos de liderança.',
    });
  });

  it('trata cargo inválido (22023) como recusa', async () => {
    mockSelect.mockResolvedValue({
      data: null,
      error: { code: '22023', message: 'Cargo inválido.' },
    });

    const result = await changeUserRole('u1', 'chefe');

    expect(result).toEqual({ ok: false, kind: 'denied', message: 'Cargo inválido.' });
  });

  it('trata 0 linhas como recusa: a política filtrou a linha e o PostgREST não devolve erro', async () => {
    mockSelect.mockResolvedValue({ data: [], error: null });

    const result = await changeUserRole('u1', 'member');

    expect(result).toEqual({
      ok: false,
      kind: 'denied',
      message: 'Você não tem permissão para alterar este cargo.',
    });
  });

  it('erro de rede ou de sessão vira aviso genérico, sem mostrar a mensagem técnica', async () => {
    mockSelect.mockResolvedValue({
      data: null,
      error: { code: 'PGRST301', message: 'JWT expired' },
    });

    const result = await changeUserRole('u1', 'member');

    expect(result).toEqual({ ok: false, kind: 'error', message: 'Erro ao alterar cargo.' });
  });
});
