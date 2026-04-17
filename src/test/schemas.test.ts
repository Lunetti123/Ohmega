import { describe, it, expect } from 'vitest';
import {
  comunicadoSchema,
  projetoSchema,
  eventoSchema,
  inventarioSchema,
  equipeSchema,
  getFirstZodError,
} from '../lib/schemas';

// ── comunicadoSchema ──────────────────────────────────────────────────────────
describe('comunicadoSchema', () => {
  const valid = { title: 'Reunião geral', body: 'Texto do comunicado aqui.', type: 'info', is_pinned: false };

  it('valida dados corretos', () => {
    expect(comunicadoSchema.safeParse(valid).success).toBe(true);
  });

  it('rejeita título muito curto', () => {
    const err = getFirstZodError(comunicadoSchema, { ...valid, title: 'Ab' });
    expect(err).toContain('3 caracteres');
  });

  it('rejeita título muito longo', () => {
    const err = getFirstZodError(comunicadoSchema, { ...valid, title: 'A'.repeat(101) });
    expect(err).toContain('100 caracteres');
  });

  it('rejeita body muito curto', () => {
    const err = getFirstZodError(comunicadoSchema, { ...valid, body: 'Ok' });
    expect(err).toContain('5 caracteres');
  });
});

// ── projetoSchema ─────────────────────────────────────────────────────────────
describe('projetoSchema', () => {
  const valid = {
    title: 'Projeto Teste', description: '', type: 'desenvolvimento',
    status: 'ativo', priority: 'media', start_date: '2026-01-01',
    end_date: '2026-12-31', estimated_hours: '100', cover_color: '#00FFA3',
    reviewer_id: '', reviewer_name: '',
  };

  it('valida dados corretos', () => {
    expect(projetoSchema.safeParse(valid).success).toBe(true);
  });

  it('rejeita nome muito curto', () => {
    const err = getFirstZodError(projetoSchema, { ...valid, title: 'A' });
    expect(err).toContain('2 caracteres');
  });

  it('rejeita tipo vazio', () => {
    const err = getFirstZodError(projetoSchema, { ...valid, type: '' });
    expect(err).toContain('tipo do projeto');
  });

  it('rejeita descrição muito longa', () => {
    const err = getFirstZodError(projetoSchema, { ...valid, description: 'x'.repeat(501) });
    expect(err).toContain('500 caracteres');
  });
});

// ── eventoSchema ──────────────────────────────────────────────────────────────
describe('eventoSchema', () => {
  const valid = {
    title: 'Reunião semanal', description: '', event_date: '2026-04-01',
    start_time: '09:00', end_time: '10:00', event_type: 'reuniao',
    custom_emoji: '📅', custom_color: '#00FFA3', recurrence_type: 'none',
    recurrence_end_date: '', location: 'Sala 101', priority: 'normal',
    status: 'agendado', selectedMembers: [], notify_1w: false, notify_1d: false,
  };

  it('valida dados corretos', () => {
    expect(eventoSchema.safeParse(valid).success).toBe(true);
  });

  it('rejeita título muito curto', () => {
    const err = getFirstZodError(eventoSchema, { ...valid, title: 'A' });
    expect(err).toContain('2 caracteres');
  });

  it('rejeita data vazia', () => {
    const err = getFirstZodError(eventoSchema, { ...valid, event_date: '' });
    expect(err).toContain('data do evento');
  });
});

// ── inventarioSchema ──────────────────────────────────────────────────────────
describe('inventarioSchema', () => {
  const valid = { name: 'Resistor 10kΩ', description: '', quantity: 50, location: 'Prateleira A', state: 'disponivel' };

  it('valida dados corretos', () => {
    expect(inventarioSchema.safeParse(valid).success).toBe(true);
  });

  it('rejeita nome muito curto', () => {
    const err = getFirstZodError(inventarioSchema, { ...valid, name: 'A' });
    expect(err).toContain('2 caracteres');
  });

  it('rejeita quantidade negativa', () => {
    const err = getFirstZodError(inventarioSchema, { ...valid, quantity: -1 });
    expect(err).toContain('negativa');
  });

  it('aceita quantidade zero', () => {
    expect(inventarioSchema.safeParse({ ...valid, quantity: 0 }).success).toBe(true);
  });

  it('coerce string para número na quantidade', () => {
    expect(inventarioSchema.safeParse({ ...valid, quantity: '10' }).success).toBe(true);
  });
});

// ── equipeSchema ──────────────────────────────────────────────────────────────
describe('equipeSchema', () => {
  const valid = { name: 'Elétrica', description: 'Equipe de circuitos', color: '#00FFA3' };

  it('valida dados corretos', () => {
    expect(equipeSchema.safeParse(valid).success).toBe(true);
  });

  it('rejeita nome muito curto', () => {
    const err = getFirstZodError(equipeSchema, { ...valid, name: 'A' });
    expect(err).toContain('2 caracteres');
  });

  it('rejeita nome muito longo', () => {
    const err = getFirstZodError(equipeSchema, { ...valid, name: 'X'.repeat(61) });
    expect(err).toContain('60 caracteres');
  });

  it('rejeita descrição muito longa', () => {
    const err = getFirstZodError(equipeSchema, { ...valid, description: 'x'.repeat(301) });
    expect(err).toContain('300 caracteres');
  });
});

// ── getFirstZodError ──────────────────────────────────────────────────────────
describe('getFirstZodError', () => {
  it('retorna null para dados válidos', () => {
    const data = { title: 'Reunião geral', body: 'Texto do comunicado aqui.', type: 'info', is_pinned: false };
    expect(getFirstZodError(comunicadoSchema, data)).toBeNull();
  });

  it('retorna string de erro para dados inválidos', () => {
    const err = getFirstZodError(comunicadoSchema, { title: '', body: '', type: '', is_pinned: false });
    expect(typeof err).toBe('string');
    expect(err!.length).toBeGreaterThan(0);
  });
});
