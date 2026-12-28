import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: { from: vi.fn() },
}));

import { AuthContext, type AuthContextValue } from '../features/auth/authContext';
import {
  BOOKINGS_STORAGE_KEY,
  createBooking,
  findBookingConflict,
  getLocalBookingsSnapshot,
} from '../features/agendamento/api';
import { formatIsoDateLocal } from '../features/agendamento/data';
import { GUEST_EVALUATION_PROFILE } from '../lib/publicMode';
import Agendamento from '../pages/Agendamento';

const GUEST_AUTH: AuthContextValue = {
  status: 'unauthenticated',
  profile: null,
  error: null,
  reason: null,
  refresh: vi.fn(async () => null),
  signOut: vi.fn(async () => {}),
};

function renderAgendamento(auth: AuthContextValue = GUEST_AUTH) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={['/agendamento']}>
        <Agendamento />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('Regras de conflito e validação do agendamento', () => {
  const todayIso = formatIsoDateLocal();

  beforeEach(() => {
    localStorage.clear();
  });

  it('bloqueia reserva no mesmo espaço quando há sobreposição de horário', () => {
    const existing = getLocalBookingsSnapshot(todayIso);
    const conflict = findBookingConflict(
      {
        spaceId: 'bancada-eletronica',
        bookingDate: todayIso,
        startTime: '09:00',
        endTime: '11:00',
      },
      existing,
    );
    expect(conflict).toBeDefined();
    expect(conflict?.spaceId).toBe('bancada-eletronica');
  });

  it('bloqueia reserva da Sala Completa quando uma bancada já está ocupada no horário', async () => {
    const result = await createBooking(
      {
        spaceId: 'sala-completa',
        requesterName: 'Pesquisadora Teste',
        requesterEmail: 'pesquisa@ufmt.br',
        area: 'Pesquisa / TCC UFMT',
        bookingDate: todayIso,
        startTime: '09:00',
        endTime: '11:00',
        participants: 10,
        purpose: 'Oficina de validação integrada com todos os grupos.',
        rulesAccepted: true,
      },
      todayIso,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.kind).toBe('conflict');
      expect(result.message).toMatch(/Conflito de espaço integrado/i);
    }
  });

  it('bloqueia reserva quando número de participantes excede a capacidade', async () => {
    const result = await createBooking(
      {
        spaceId: 'estacao-simulacao',
        requesterName: 'Pesquisador Teste',
        requesterEmail: 'pesquisa@ufmt.br',
        area: 'Pesquisa / TCC UFMT',
        bookingDate: todayIso,
        startTime: '14:00',
        endTime: '16:00',
        participants: 8,
        purpose: 'Simulação em grupo acima do limite da estação.',
        rulesAccepted: true,
      },
      todayIso,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.kind).toBe('capacity');
    }
  });
});

describe('Página /agendamento', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('permite reservar horário sem login, exibe protocolo e permite cancelar', async () => {
    renderAgendamento();

    expect(
      await screen.findByRole('heading', { level: 1, name: /Agendamento do Laboratório e Sala/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Nova Reserva/i })[0]);

    fireEvent.change(screen.getByLabelText(/Espaço ou bancada/i), {
      target: { value: 'bancada-motores' },
    });
    fireEvent.change(screen.getByLabelText(/Nome completo da pessoa responsável/i), {
      target: { value: 'Ana Ribeiro' },
    });
    fireEvent.change(screen.getByLabelText(/E-mail institucional ou contato/i), {
      target: { value: 'ana.ribeiro@ufmt.br' },
    });
    fireEvent.change(screen.getByLabelText(/Horário de início/i), {
      target: { value: '14:00' },
    });
    fireEvent.change(screen.getByLabelText(/Horário de término/i), {
      target: { value: '16:00' },
    });
    fireEvent.change(screen.getByLabelText(/Finalidade da atividade/i), {
      target: { value: 'Ensaio experimental de controle de tração para iniciação científica.' },
    });
    fireEvent.click(screen.getByLabelText(/Declaro ciência das Regras de Uso/i));

    fireEvent.click(screen.getByRole('button', { name: /Confirmar Reserva/i }));

    expect(await screen.findByText(/Comprovante de reserva confirmada/i)).toBeInTheDocument();
    expect(localStorage.getItem(BOOKINGS_STORAGE_KEY)).toContain('Ana Ribeiro');

    fireEvent.click(screen.getByRole('button', { name: /Cancelar reserva/i }));

    await waitFor(() => {
      expect(screen.queryByText(/Comprovante de reserva confirmada/i)).not.toBeInTheDocument();
    });
  }, 15000);

  it('funciona sem emojis e exibe link direto para o Regimento Interno em PDF', async () => {
    const { container } = renderAgendamento({
      ...GUEST_AUTH,
      profile: GUEST_EVALUATION_PROFILE,
    });
    await screen.findByRole('heading', { level: 1, name: /Agendamento do Laboratório e Sala/i });

    expect(container.textContent ?? '').not.toMatch(/\p{Extended_Pictographic}/u);
    const pdfLinks = screen.getAllByRole('link', { name: /Regimento Interno \(PDF\)/i });
    expect(pdfLinks[0]).toHaveAttribute('href', '/docs/regimento-interno-ohmega.pdf');
  });
});
