import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client, isSupabaseConfigured: true };
});
vi.mock('../features/auth/useAuth', async () => {
  const { fakeAuthModule } = await import('./pageTestUtils');
  return fakeAuthModule();
});
vi.mock('../lib/audit', () => ({ logAudit: vi.fn() }));
vi.mock('../lib/csv', () => ({ exportToCSV: vi.fn() }));
// A exportação em PDF é testada à parte: aqui o jsPDF só precisa existir.
vi.mock('jspdf', () => ({ default: vi.fn() }));
vi.mock('jspdf-autotable', () => ({ default: vi.fn() }));

import Membros from '../pages/Membros';
import { logAudit } from '../lib/audit';
import { exportToCSV } from '../lib/csv';
import { fakeSupabase, type FakeCall } from './fakeSupabase';
import { makeProfile, renderPage, testAuth } from './pageTestUtils';

const USERS = [
  {
    id: 'u-me',
    name: 'Lucas',
    email: 'lucas@ohmega.dev',
    role: 'professora',
    avatar_url: null,
    joined_project_at: '2026-03-01',
  },
  {
    id: 'u-ana',
    name: 'Ana Souza',
    email: 'ana@ohmega.dev',
    role: 'member',
    avatar_url: null,
    joined_project_at: null,
  },
  {
    id: 'u-bia',
    name: 'Bia Lima',
    email: 'bia@ohmega.dev',
    role: 'public',
    avatar_url: null,
    joined_project_at: null,
  },
];
const TEAMS = [
  {
    id: 't1',
    name: 'Powertrain',
    description: 'Motor e bateria',
    color: '#3B82F6',
    created_by: 'u-ana',
  },
];
const TEAM_MEMBERS = [
  {
    id: 'tm1',
    team_id: 't1',
    user_id: 'u-ana',
    sub_role: 'Líder',
    sub_role_description: 'Coordena',
  },
];
const TEAM_ROLES = [{ id: 'r1', name: 'Programador', description: null, color: '#00FFA3' }];

function setupBanco(
  roleChange: (call: FakeCall) => { data?: unknown } = () => ({ data: [{ id: 'u-ana' }] }),
) {
  fakeSupabase.setTable('users', call =>
    call.op === 'update' ? roleChange(call) : { data: USERS },
  );
  fakeSupabase.setTable('teams', call => (call.op === 'select' ? { data: TEAMS } : {}));
  fakeSupabase.setTable('team_members', call =>
    call.op === 'select' ? { data: TEAM_MEMBERS } : {},
  );
  fakeSupabase.setTable('team_roles', { data: TEAM_ROLES });
}

async function abrirPagina(role: 'professora' | 'secretario' | 'member' = 'professora') {
  testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas', role });
  const view = renderPage(<Membros />);
  await screen.findByText('Gerir Equipe');
  return view;
}

describe('página Membros', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fakeSupabase.reset();
    setupBanco();
    testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas', role: 'professora' });
  });

  it('mostra a tela de carregamento e depois o cabeçalho, os contadores e as contas', async () => {
    renderPage(<Membros />);
    expect(screen.getByText('Identificando os condutores...')).toBeInTheDocument();

    await screen.findByText('Gerir Equipe');

    // Cada contador é um parágrafo logo abaixo do número ("Equipes" também é o nome de uma aba)
    const valorDe = (label: string) =>
      screen.getAllByText(label).find(element => element.tagName === 'P')?.previousElementSibling
        ?.textContent;
    expect(valorDe('Total de contas')).toBe('3');
    expect(valorDe('Membros ativos')).toBe('2');
    expect(valorDe('Aguardando acesso')).toBe('1');
    expect(valorDe('Equipes')).toBe('1');

    expect(screen.getByText('Ana Souza')).toBeInTheDocument();
    expect(screen.getByText('(você)')).toBeInTheDocument();
    expect(screen.getByText('Aguardando aprovação')).toBeInTheDocument();
    expect(screen.getByText(/desde março de 2026/)).toBeInTheDocument();
  });

  it('só pede as colunas que a tela usa (nunca select *)', async () => {
    await abrirPagina();

    const selects = fakeSupabase.calls.filter(call => call.op === 'select');
    expect(selects.length).toBeGreaterThanOrEqual(4);
    expect(selects.every(call => call.columns && !call.columns.includes('*'))).toBe(true);
  });

  it('a busca filtra por nome ou e-mail e o filtro por cargo reduz a lista', async () => {
    await abrirPagina();

    fireEvent.change(screen.getByPlaceholderText('Buscar por nome ou e-mail...'), {
      target: { value: 'bia@' },
    });
    expect(screen.getByText('Bia Lima')).toBeInTheDocument();
    expect(screen.queryByText('Ana Souza')).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Buscar por nome ou e-mail...'), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByDisplayValue('Todos os cargos'), { target: { value: 'member' } });
    expect(screen.getByText('Ana Souza')).toBeInTheDocument();
    expect(screen.queryByText('Bia Lima')).not.toBeInTheDocument();
  });

  it('a busca continua preenchida depois de ir para a aba Equipes e voltar', async () => {
    await abrirPagina();

    fireEvent.change(screen.getByPlaceholderText('Buscar por nome ou e-mail...'), {
      target: { value: 'ana' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Equipes' }));
    expect(await screen.findByText('Powertrain')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Membros' }));

    expect(screen.getByPlaceholderText('Buscar por nome ou e-mail...')).toHaveValue('ana');
  });

  it('troca o cargo de outra conta, grava a auditoria e avisa', async () => {
    await abrirPagina();

    fireEvent.change(screen.getByDisplayValue('Integrante'), { target: { value: 'admin' } });

    expect(await screen.findByText('Cargo de Ana Souza atualizado.')).toBeInTheDocument();
    const update = fakeSupabase.callsTo('users', 'update')[0];
    expect(update.payload).toEqual({ role: 'admin' });
    expect(update.filters).toContainEqual(['eq', 'id', 'u-ana']);
    expect(logAudit).toHaveBeenCalledWith('Alterou role', 'Ana Souza: → admin', 'user', 'u-ana');
  });

  it('mostra o aviso do banco quando ele recusa a troca e não grava auditoria', async () => {
    setupBanco(() => ({ data: [] }));
    await abrirPagina();

    fireEvent.change(screen.getByDisplayValue('Integrante'), { target: { value: 'admin' } });

    expect(
      await screen.findByText('Você não tem permissão para alterar este cargo.'),
    ).toBeInTheDocument();
    expect(logAudit).not.toHaveBeenCalled();
  });

  it('o seletor de cargo não aparece na própria conta', async () => {
    await abrirPagina();

    // Duas contas editáveis (Ana e Bia) + o filtro de cargos da lista
    expect(screen.getAllByRole('combobox')).toHaveLength(3);
  });

  it('o secretário não vê cargos de liderança para atribuir', async () => {
    await abrirPagina('secretario');

    const seletorDaAna = screen.getByDisplayValue('Integrante');
    const opcoes = within(seletorDaAna)
      .getAllByRole('option')
      .map(option => option.textContent);
    expect(opcoes).toEqual(['Secretário', 'Integrante', 'Acesso pendente']);
  });

  it('rebaixar para "Acesso pendente" pede confirmação antes de gravar', async () => {
    await abrirPagina();

    fireEvent.change(screen.getByDisplayValue('Integrante'), { target: { value: 'public' } });
    expect(fakeSupabase.callsTo('users', 'update')).toHaveLength(0);
    expect(screen.getByText('Remover Acesso', { selector: 'h3' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remover Acesso' }));

    await waitFor(() => expect(fakeSupabase.callsTo('users', 'update')).toHaveLength(1));
    expect(fakeSupabase.callsTo('users', 'update')[0].payload).toEqual({ role: 'public' });
  });

  it('exporta a lista em CSV com as equipes de cada pessoa', async () => {
    await abrirPagina();

    fireEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }));

    expect(exportToCSV).toHaveBeenCalledTimes(1);
    const [filename, headers, rows] = vi.mocked(exportToCSV).mock.calls[0];
    expect(filename).toMatch(/^ohmega-membros-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(headers).toEqual(['Nome', 'Email', 'Cargo', 'Equipes', 'Membro desde']);
    expect(rows).toContainEqual(['Ana Souza', 'ana@ohmega.dev', 'Integrante', 'Powertrain', '']);
    expect(await screen.findByText('Lista exportada! 📋')).toBeInTheDocument();
  });

  describe('aba Equipes', () => {
    async function abrirEquipes(role: 'professora' | 'secretario' | 'member' = 'professora') {
      await abrirPagina(role);
      fireEvent.click(screen.getByRole('button', { name: 'Equipes' }));
      await screen.findByText('Powertrain');
    }

    it('lista a equipe e abre os participantes com o cargo dentro dela', async () => {
      await abrirEquipes();
      expect(screen.getByText('Motor e bateria')).toBeInTheDocument();
      expect(screen.getByText('1 membro')).toBeInTheDocument();
      expect(screen.queryByText('Líder')).not.toBeInTheDocument();

      const card = screen.getByText('Powertrain').closest('div.rounded-2xl') as HTMLElement;
      const botoes = within(card).getAllByRole('button');
      fireEvent.click(botoes[botoes.length - 1]);

      expect(screen.getByText('Líder')).toBeInTheDocument();
      expect(screen.getByText(/Coordena/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Adicionar membro à equipe/ })).toBeInTheDocument();
    });

    it('cria uma equipe nova com o criador e a cor escolhida', async () => {
      await abrirEquipes();

      fireEvent.click(screen.getByRole('button', { name: /Nova Equipe/ }));
      fireEvent.change(screen.getByPlaceholderText('Nome da equipe *'), {
        target: { value: 'Eletrônica' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Criar Equipe ⚡' }));

      expect(await screen.findByText('Equipe criada! ⚡')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('teams', 'insert')[0].payload).toEqual({
        name: 'Eletrônica',
        description: null,
        color: '#00FFA3',
        created_by: 'u-me',
      });
      expect(logAudit).toHaveBeenCalledWith('Criou equipe', 'Eletrônica', 'team', undefined);
    });

    it('o integrante comum não vê os botões de gestão', async () => {
      testAuth.profile = makeProfile({ role: 'member' });
      // Quem entra aqui já passou pelo guard de /membros: o teste só olha a tela.
      await abrirEquipes('member');

      expect(screen.queryByRole('button', { name: /Nova Equipe/ })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Cargos/ })).not.toBeInTheDocument();
    });

    it('adiciona uma pessoa à equipe com o cargo escolhido', async () => {
      await abrirEquipes();
      const card = screen.getByText('Powertrain').closest('div.rounded-2xl') as HTMLElement;
      const botoes = within(card).getAllByRole('button');
      fireEvent.click(botoes[botoes.length - 1]);

      fireEvent.click(screen.getByRole('button', { name: /Adicionar membro à equipe/ }));
      const seletor = screen.getByDisplayValue('Selecione um membro...');
      // Ana já está na equipe: só Lucas e Bia aparecem para escolher
      expect(
        within(seletor)
          .getAllByRole('option')
          .map(option => option.textContent),
      ).toEqual(['Selecione um membro...', 'Lucas — Professora', 'Bia Lima — Acesso pendente ⚠️']);

      fireEvent.change(seletor, { target: { value: 'u-bia' } });
      expect(screen.getByText(/Esta pessoa está em aguardo/)).toBeInTheDocument();
      fireEvent.change(screen.getByDisplayValue('Sem cargo específico'), {
        target: { value: 'Programador' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Adicionar à Equipe ⚡' }));

      expect(await screen.findByText('Bia Lima adicionado à equipe! ⚡')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('team_members', 'insert')[0].payload).toEqual({
        team_id: 't1',
        user_id: 'u-bia',
        sub_role: 'Programador',
        sub_role_description: null,
      });
    });
  });
});
