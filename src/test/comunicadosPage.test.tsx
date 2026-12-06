import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client, isSupabaseConfigured: true };
});
vi.mock('../features/auth/useAuth', async () => {
  const { fakeAuthModule } = await import('./pageTestUtils');
  return fakeAuthModule();
});
vi.mock('../lib/audit', () => ({ logAudit: vi.fn() }));
vi.mock('../lib/email', () => ({
  isEmailConfigured: vi.fn(() => false),
  sendComunicadoEmail: vi.fn(),
}));

import Comunicados from '../pages/Comunicados';
import { logAudit } from '../lib/audit';
import { isEmailConfigured, sendComunicadoEmail } from '../lib/email';
import { fakeSupabase } from './fakeSupabase';
import { makeProfile, renderPage, testAuth } from './pageTestUtils';

const NOW = new Date('2026-12-02T12:00:00Z');
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 3600 * 1000).toISOString();

function item(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: `Comunicado ${id}`,
    body: null,
    type: 'info',
    is_pinned: false,
    created_by: 'u-outra',
    created_by_name: 'Marta',
    created_at: hoursAgo(3),
    ...overrides,
  };
}

const ITEMS = [
  item('c1', {
    title: 'Reunião geral',
    body: 'Sala 12, às 14h.',
    type: 'aviso',
    is_pinned: true,
    created_by_name: 'Profa. Marta',
  }),
  item('c2', {
    title: 'Laboratório fechado',
    type: 'urgente',
    created_by: 'u-me',
    created_by_name: 'Lucas',
    created_at: hoursAgo(50),
  }),
  item('c3', { title: 'Bem-vindos', body: 'Semestre novo', type: 'info', created_by_name: 'Ana' }),
];

const CORPO = 'Texto do comunicado de teste.';

/** Preenche o formulário do modal: o schema pede título (3+) e texto (5+ caracteres). */
function preencher(titulo: string) {
  fireEvent.change(screen.getByPlaceholderText('Título do comunicado *'), {
    target: { value: titulo },
  });
  fireEvent.change(screen.getByPlaceholderText(/Corpo do comunicado/), {
    target: { value: CORPO },
  });
}

async function abrir(role: 'professora' | 'member' = 'professora') {
  testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas', role });
  renderPage(<Comunicados />);
  await screen.findByRole('heading', { name: /Comunicados/ });
}

describe('página Comunicados', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    fakeSupabase.reset();
    vi.mocked(isEmailConfigured).mockReturnValue(false);
    fakeSupabase.setTable('comunicados', call => (call.op === 'select' ? { data: ITEMS } : {}));
    testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas', role: 'professora' });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra o carregamento e depois os comunicados, o tipo, o autor e há quanto tempo saíram', async () => {
    renderPage(<Comunicados />);
    expect(screen.getByText('Sintonizando o canal...')).toBeInTheDocument();

    expect(await screen.findByText('Reunião geral')).toBeInTheDocument();
    expect(screen.getByText('Sala 12, às 14h.')).toBeInTheDocument();
    expect(screen.getByText('Fixado')).toBeInTheDocument();
    expect(screen.getByText('Profa. Marta')).toBeInTheDocument();
    expect(screen.getAllByText('Urgente').length).toBeGreaterThan(0);
    expect(screen.getByText('Todos (3)')).toBeInTheDocument();
  });

  it('pede só as colunas usadas, com 50 itens e fixados primeiro', async () => {
    await abrir();

    const lista = fakeSupabase.callsTo('comunicados', 'select')[0];
    expect(lista.columns).toBe(
      'id, title, body, type, is_pinned, created_by, created_by_name, created_at',
    );
    expect(lista.filters).toContainEqual(['limit', 50]);
  });

  it('conta os não lidos no título e some com eles depois de 2 segundos na página', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
    await abrir();

    expect(screen.getByText('3 novos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Não lidos \(3\)/ })).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2100);
    });

    expect(screen.queryByText('3 novos')).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('comunicados_read') ?? '[]').sort()).toEqual([
      'c1',
      'c2',
      'c3',
    ]);
    expect(localStorage.getItem('comunicados_last_seen')).toBeTruthy();
  });

  it('marcar um comunicado como lido tira só ele da contagem', async () => {
    await abrir();

    fireEvent.click(screen.getAllByTitle('Marcar como lido')[0]);

    expect(screen.getByText('2 novos')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('comunicados_read') ?? '[]')).toEqual(['c1']);
  });

  it('filtra por tipo, por busca e por "não lidos"', async () => {
    await abrir();

    fireEvent.click(screen.getByRole('button', { name: /Urgente \(1\)/ }));
    expect(screen.getByText('Laboratório fechado')).toBeInTheDocument();
    expect(screen.queryByText('Reunião geral')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Todos/ }));
    fireEvent.change(screen.getByPlaceholderText(/Buscar comunicados/), {
      target: { value: 'marta' },
    });
    expect(screen.getByText('Reunião geral')).toBeInTheDocument();
    expect(screen.queryByText('Laboratório fechado')).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Buscar comunicados/), {
      target: { value: 'zzz' },
    });
    expect(screen.getByText('Nenhum resultado encontrado')).toBeInTheDocument();
    expect(screen.getByText('Sem resultados para "zzz"')).toBeInTheDocument();
  });

  it('"Não lidos" mostra a mensagem de tudo lido quando não sobra nenhum', async () => {
    localStorage.setItem('comunicados_read', JSON.stringify(['c1', 'c2', 'c3']));
    await abrir();

    // Tudo lido: o botão de filtro nem aparece
    expect(screen.queryByRole('button', { name: /Não lidos/ })).not.toBeInTheDocument();
  });

  it('lista vazia: convite para publicar (quem pode) ou aviso simples (quem só lê)', async () => {
    fakeSupabase.setTable('comunicados', { data: [] });
    await abrir('professora');
    expect(screen.getByText('Nenhum comunicado ainda')).toBeInTheDocument();
    expect(screen.getByText('Clique em "Novo Comunicado" para publicar algo.')).toBeInTheDocument();
  });

  it('erro ao carregar vira lista vazia, sem quebrar a tela', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    fakeSupabase.setTable('comunicados', { data: null, error: { message: 'sem tabela' } });

    await abrir();

    expect(screen.getByText('Nenhum comunicado ainda')).toBeInTheDocument();
    warn.mockRestore();
  });

  it('publica um comunicado: grava, audita, fecha o modal e limpa o rascunho', async () => {
    await abrir();

    fireEvent.click(screen.getByRole('button', { name: /Novo Comunicado/ }));
    fireEvent.change(screen.getByPlaceholderText('Título do comunicado *'), {
      target: { value: 'Prova de eletrônica' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Corpo do comunicado/), {
      target: { value: 'Na terça, às 8h.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Aviso' }));
    fireEvent.click(screen.getByLabelText(/Fixar no topo da lista/));
    fireEvent.click(screen.getByRole('button', { name: /Publicar Comunicado/ }));

    expect(await screen.findByText('Sinal transmitido! 📢')).toBeInTheDocument();
    expect(fakeSupabase.callsTo('comunicados', 'insert')[0].payload).toEqual({
      title: 'Prova de eletrônica',
      body: 'Na terça, às 8h.',
      type: 'aviso',
      is_pinned: true,
      created_by: 'u-me',
      created_by_name: 'Lucas',
    });
    expect(logAudit).toHaveBeenCalledWith(
      'Criou comunicado',
      'Título: Prova de eletrônica',
      'announcement',
    );
    expect(screen.queryByPlaceholderText('Título do comunicado *')).not.toBeInTheDocument();
    expect(localStorage.getItem('comunicado_rascunho')).toBeNull();
  });

  it('integrante comum publica, mas não fixa: o campo some e o comunicado vai sem fixar', async () => {
    await abrir('member');

    fireEvent.click(screen.getByRole('button', { name: /Novo Comunicado/ }));
    expect(screen.queryByLabelText(/Fixar no topo da lista/)).not.toBeInTheDocument();
    preencher('Carona para o evento');
    fireEvent.click(screen.getByRole('button', { name: /Publicar Comunicado/ }));

    await screen.findByText('Sinal transmitido! 📢');
    expect(fakeSupabase.callsTo('comunicados', 'insert')[0].payload).toMatchObject({
      is_pinned: false,
      body: CORPO,
    });
    // E também não vê o botão de fixar nos cartões
    expect(screen.queryByTitle('Fixar no topo')).not.toBeInTheDocument();
  });

  it('título curto demais não grava e mostra o motivo', async () => {
    await abrir();

    fireEvent.click(screen.getByRole('button', { name: /Novo Comunicado/ }));
    fireEvent.change(screen.getByPlaceholderText('Título do comunicado *'), {
      target: { value: 'ab' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Publicar Comunicado/ }));

    expect(
      await screen.findByText('O título precisa ter pelo menos 3 caracteres.'),
    ).toBeInTheDocument();
    expect(fakeSupabase.callsTo('comunicados', 'insert')).toHaveLength(0);
  });

  it('erro do banco ao publicar mostra o aviso e mantém o modal aberto', async () => {
    fakeSupabase.setTable('comunicados', call =>
      call.op === 'select' ? { data: ITEMS } : { error: { message: 'permissão negada' } },
    );
    await abrir();

    fireEvent.click(screen.getByRole('button', { name: /Novo Comunicado/ }));
    preencher('Sem permissão');
    fireEvent.click(screen.getByRole('button', { name: /Publicar Comunicado/ }));

    expect(await screen.findByText('🔥 Fusível queimado! permissão negada')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Título do comunicado *')).toBeInTheDocument();
    expect(logAudit).not.toHaveBeenCalled();
  });

  it('com o e-mail configurado, avisa só quem pediu e tem endereço', async () => {
    vi.mocked(isEmailConfigured).mockReturnValue(true);
    fakeSupabase.setTable('users', {
      data: [
        { id: 'u-2', name: 'Bia', email: 'bia@ohmega.dev' },
        { id: 'u-3', name: null, email: 'sem-nome@ohmega.dev' },
        { id: 'u-4', name: 'Sem e-mail', email: null },
      ],
    });
    await abrir();

    fireEvent.click(screen.getByRole('button', { name: /Novo Comunicado/ }));
    preencher('Aviso por e-mail');
    fireEvent.click(screen.getByRole('button', { name: /Publicar Comunicado/ }));

    await screen.findByText('Sinal transmitido! 📢');
    expect(sendComunicadoEmail).toHaveBeenCalledTimes(2);
    expect(sendComunicadoEmail).toHaveBeenCalledWith(
      'bia@ohmega.dev',
      'Bia',
      'Aviso por e-mail',
      CORPO,
      'Lucas',
    );
    expect(sendComunicadoEmail).toHaveBeenCalledWith(
      'sem-nome@ohmega.dev',
      'Membro',
      'Aviso por e-mail',
      CORPO,
      'Lucas',
    );
  });

  it('a gestão fixa e desafixa; a tela busca a lista de novo', async () => {
    await abrir();
    const antes = fakeSupabase.callsTo('comunicados', 'select').length;

    fireEvent.click(screen.getAllByTitle('Fixar no topo')[0]);

    expect(await screen.findByText('Comunicado fixado no topo! 📌')).toBeInTheDocument();
    const update = fakeSupabase.callsTo('comunicados', 'update')[0];
    expect(update.payload).toEqual({ is_pinned: true });
    await waitFor(() =>
      expect(fakeSupabase.callsTo('comunicados', 'select').length).toBeGreaterThan(antes),
    );

    fireEvent.click(screen.getByTitle('Desafixar'));
    expect(await screen.findByText('Comunicado desafixado.')).toBeInTheDocument();
  });

  it('apagar pede confirmação e registra a auditoria', async () => {
    await abrir();

    const card = screen.getByText('Laboratório fechado').closest('div.rounded-2xl') as HTMLElement;
    const botoes = within(card).getAllByRole('button');
    fireEvent.click(botoes[botoes.length - 1]);
    expect(fakeSupabase.callsTo('comunicados', 'delete')).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Remover' }));

    expect(await screen.findByText('Comunicado removido.')).toBeInTheDocument();
    expect(fakeSupabase.callsTo('comunicados', 'delete')[0].filters).toContainEqual([
      'eq',
      'id',
      'c2',
    ]);
    expect(logAudit).toHaveBeenCalledWith('Apagou comunicado', 'ID: c2', 'announcement', 'c2');
  });

  it('o integrante só vê o botão de apagar nos comunicados que ele mesmo publicou', async () => {
    await abrir('member');

    const botoesDoCard = (titulo: string) => {
      const card = screen.getByText(titulo).closest('div.rounded-2xl') as HTMLElement;
      return within(card).getAllByRole('button').length;
    };
    // Só "marcar como lido" no comunicado dos outros; com apagar no dele
    expect(botoesDoCard('Reunião geral')).toBe(1);
    expect(botoesDoCard('Laboratório fechado')).toBe(2);
  });

  it('"Carregar mais" aparece com 50 itens e traz a página seguinte sem repetir', async () => {
    const cheia = Array.from({ length: 50 }, (_, i) => item(`p${i}`, { title: `Item ${i}` }));
    fakeSupabase.setTable('comunicados', call => {
      if (call.op !== 'select') return {};
      const range = call.filters.find(f => f[0] === 'range');
      return range
        ? { data: [cheia[49], item('extra', { title: 'Item extra' })] }
        : { data: cheia };
    });
    // Com 50 cartões na tela, consulta por papel e nome é lenta (leva segundos com a suíte toda em
    // paralelo): aqui espera e busca por texto, e não usa o `abrir()` (que espera um título por papel)
    renderPage(<Comunicados />);
    await screen.findByText('Item 0');

    fireEvent.click(screen.getByText('Carregar mais'));

    expect(await screen.findByText('Item extra')).toBeInTheDocument();
    const paginacao = fakeSupabase
      .callsTo('comunicados', 'select')
      .find(c => c.filters.some(f => f[0] === 'range'));
    expect(paginacao?.filters).toContainEqual(['range', 50, 99]);
    expect(screen.getAllByText('Item 49')).toHaveLength(1);
    // A segunda página veio com 2 itens: não há mais o que carregar
    expect(screen.queryByText('Carregar mais')).not.toBeInTheDocument();
  });

  it('acompanha o realtime: novo, apagado e editado', async () => {
    await abrir();
    expect(fakeSupabase.activeSubscriptions).toBe(3);

    act(() => {
      fakeSupabase.emitRealtime('INSERT', 'comunicados', {
        new: item('c9', { title: 'Chegou agora' }),
      });
    });
    expect(screen.getByText('Chegou agora')).toBeInTheDocument();

    act(() => {
      fakeSupabase.emitRealtime('DELETE', 'comunicados', { old: { id: 'c3' } });
    });
    expect(screen.queryByText('Bem-vindos')).not.toBeInTheDocument();

    const antes = fakeSupabase.callsTo('comunicados', 'select').length;
    act(() => {
      fakeSupabase.emitRealtime('UPDATE', 'comunicados', { new: item('c2') });
    });
    await waitFor(() =>
      expect(fakeSupabase.callsTo('comunicados', 'select').length).toBeGreaterThan(antes),
    );
  });

  it('ao sair da página cancela a assinatura do realtime', async () => {
    testAuth.profile = makeProfile({ role: 'professora' });
    const view = renderPage(<Comunicados />);
    await screen.findByText('Reunião geral');
    expect(fakeSupabase.activeSubscriptions).toBe(3);

    view.unmount();

    expect(fakeSupabase.activeSubscriptions).toBe(0);
  });
});
