import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';

const { mockNavigate, mockAutoTable, docCalls } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockAutoTable: vi.fn(),
  docCalls: { saved: [] as string[] },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});
vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client, isSupabaseConfigured: true };
});
vi.mock('../features/auth/useAuth', async () => {
  const { fakeAuthModule } = await import('./pageTestUtils');
  return fakeAuthModule();
});
vi.mock('../lib/audit', () => ({ logAudit: vi.fn() }));
vi.mock('jspdf', () => ({
  default: vi.fn(function () {
    return {
      setFontSize: vi.fn(),
      setTextColor: vi.fn(),
      text: vi.fn(),
      save: (name: string) => docCalls.saved.push(name),
    };
  }),
}));
vi.mock('jspdf-autotable', () => ({ default: mockAutoTable }));

import Projetos from '../pages/Projetos';
import { logAudit } from '../lib/audit';
import { fakeSupabase } from './fakeSupabase';
import { makeProfile, renderPage, testAuth } from './pageTestUtils';

const NOW = new Date('2026-12-02T12:00:00Z');

function projeto(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: `Projeto ${id}`,
    description: null,
    type: 'projeto',
    status: 'ativo',
    priority: 'media',
    start_date: null,
    end_date: null,
    estimated_hours: null,
    cover_color: null,
    reviewer_id: null,
    reviewer_name: null,
    created_at: '2026-10-01T00:00:00Z',
    ...overrides,
  };
}

const PROJETOS = [
  projeto('p1', {
    title: 'Carro elétrico',
    description: 'Protótipo do powertrain',
    priority: 'alta',
    start_date: '2026-01-10',
    end_date: '2026-12-10',
    estimated_hours: 120,
    cover_color: '#3B82F6',
    reviewer_id: 'u-prof',
    reviewer_name: 'Profa. Marta',
    created_at: '2026-10-01T00:00:00Z',
  }),
  projeto('p2', {
    title: 'Workshop de solda',
    type: 'atividade',
    status: 'concluido',
    priority: 'baixa',
    end_date: '2026-11-20',
    created_at: '2026-11-01T00:00:00Z',
  }),
  projeto('p3', {
    title: 'Artigo de baterias',
    type: 'pesquisa',
    status: 'pausado',
    reviewer_name: 'Prof. Caio',
    created_at: '2026-09-01T00:00:00Z',
  }),
];
const TAREFAS = [
  { project_id: 'p1', status: 'concluida' },
  { project_id: 'p1', status: 'pendente' },
  { project_id: 'p1', status: 'concluida' },
  { project_id: 'p3', status: 'pendente' },
];
const MEMBROS = [{ project_id: 'p1' }, { project_id: 'p1' }, { project_id: 'p3' }];
const USUARIOS = [
  { id: 'u-prof', name: 'Profa. Marta', role: 'professora' },
  { id: 'u-ana', name: 'Ana', role: 'member' },
];

function configurarBanco() {
  fakeSupabase.setTable('projects', call =>
    call.op === 'select' ? { data: PROJETOS } : { data: { id: 'novo' } },
  );
  fakeSupabase.setTable('project_tasks', { data: TAREFAS });
  fakeSupabase.setTable('project_members', { data: MEMBROS });
  fakeSupabase.setTable('users', { data: USUARIOS });
}

async function abrir(role: 'member' | 'public' = 'member') {
  testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas', role });
  renderPage(<Projetos />);
  await screen.findByRole('heading', { name: 'Projetos e Atividades' });
}

/** Os títulos dos projetos na ordem em que aparecem na tela. */
function titulosNaTela() {
  return screen.getAllByRole('heading', { level: 3 }).map(h => h.textContent);
}

function cartao(titulo: string) {
  return screen.getByText(titulo).closest('div.rounded-2xl') as HTMLElement;
}

describe('página Projetos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    docCalls.saved.length = 0;
    fakeSupabase.reset();
    configurarBanco();
    vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra o carregamento e depois os cartões, com tipo, status, revisor e métricas', async () => {
    testAuth.profile = makeProfile({ id: 'u-me', role: 'member' });
    renderPage(<Projetos />);
    expect(screen.getByText('Inicializando o lab...')).toBeInTheDocument();

    expect(await screen.findByText('Carro elétrico')).toBeInTheDocument();
    expect(screen.getByText('Protótipo do powertrain')).toBeInTheDocument();
    expect(screen.getByText('Profa. Marta')).toBeInTheDocument();
    expect(screen.getByText('Orientador:')).toBeInTheDocument();
    // Progresso do Carro: 2 de 3 tarefas
    const carro = cartao('Carro elétrico');
    expect(within(carro).getByText('67%')).toBeInTheDocument();
    expect(within(carro).getByText('Membros').previousElementSibling).toHaveTextContent('2');
    expect(within(carro).getByText('Tarefas').previousElementSibling).toHaveTextContent('3');
  });

  it('só pede as colunas usadas e fala com as quatro tabelas', async () => {
    await abrir();

    const selects = fakeSupabase.calls.filter(call => call.op === 'select');
    expect(selects.map(call => call.table).sort()).toEqual([
      'project_members',
      'project_tasks',
      'projects',
      'users',
    ]);
    expect(selects.every(call => call.columns && !call.columns.includes('*'))).toBe(true);
  });

  it('conta os projetos por tipo e por status', async () => {
    await abrir();

    const valorDe = (label: string) =>
      screen.getAllByText(label).find(el => el.tagName === 'P' || el.tagName === 'SPAN')
        ?.previousElementSibling?.textContent;
    expect(valorDe('Total')).toBe('3');
    expect(valorDe('Ativos')).toBe('1');
    expect(valorDe('Concluídos')).toBe('1');
    expect(valorDe('Pausados')).toBe('1');
    expect(screen.getAllByText('Projeto').length).toBeGreaterThan(0);
  });

  it('o prazo aparece como dias restantes, vence hoje ou atrasado', async () => {
    fakeSupabase.setTable('projects', {
      data: [
        projeto('a', { title: 'Daqui a pouco', end_date: '2026-12-10' }),
        projeto('b', { title: 'Já passou', end_date: '2026-11-20' }),
      ],
    });
    await abrir();

    expect(within(cartao('Daqui a pouco')).getByText(/8d restantes/)).toBeInTheDocument();
    expect(within(cartao('Já passou')).getByText(/12d atrasado/)).toBeInTheDocument();
  });

  describe('filtros e ordem', () => {
    it('os mais novos vêm primeiro e a ordem por nome, prioridade e progresso é gravada no navegador', async () => {
      await abrir();
      expect(titulosNaTela()).toEqual([
        'Workshop de solda',
        'Carro elétrico',
        'Artigo de baterias',
      ]);

      const ordem = screen.getByDisplayValue('Mais recentes');
      fireEvent.change(ordem, { target: { value: 'name' } });
      expect(titulosNaTela()).toEqual([
        'Artigo de baterias',
        'Carro elétrico',
        'Workshop de solda',
      ]);
      expect(localStorage.getItem('projetos_sort')).toBe('name');

      fireEvent.change(ordem, { target: { value: 'priority' } });
      expect(titulosNaTela()[0]).toBe('Carro elétrico');

      fireEvent.change(ordem, { target: { value: 'progress' } });
      expect(titulosNaTela()[0]).toBe('Carro elétrico');
    });

    it('a ordem escolhida da última vez volta ao abrir a página', async () => {
      localStorage.setItem('projetos_sort', 'name');
      await abrir();

      expect(screen.getByDisplayValue('Nome A→Z')).toBeInTheDocument();
      expect(titulosNaTela()[0]).toBe('Artigo de baterias');
    });

    it('busca no título e na descrição', async () => {
      await abrir();
      const busca = screen.getByPlaceholderText('Buscar...');

      fireEvent.change(busca, { target: { value: 'powertrain' } });
      expect(titulosNaTela()).toEqual(['Carro elétrico']);

      fireEvent.change(busca, { target: { value: 'zzz' } });
      expect(screen.getByText('Nenhum registro encontrado')).toBeInTheDocument();
      expect(screen.getByText(/Novo Registro/, { selector: 'span' })).toBeInTheDocument();
    });

    it('filtra por status e pelo quadro do tipo (clicar de novo tira o filtro)', async () => {
      await abrir();

      fireEvent.change(screen.getByDisplayValue('Todos os status'), {
        target: { value: 'pausado' },
      });
      expect(titulosNaTela()).toEqual(['Artigo de baterias']);
      fireEvent.change(screen.getByDisplayValue('Pausado'), { target: { value: 'all' } });

      const quadroAtividade = screen
        .getAllByText('Atividade')
        .find(el => el.tagName === 'P' && el.className.includes('uppercase'))!
        .closest('button') as HTMLElement;
      fireEvent.click(quadroAtividade);
      expect(titulosNaTela()).toEqual(['Workshop de solda']);

      fireEvent.click(quadroAtividade);
      expect(titulosNaTela()).toHaveLength(3);
    });
  });

  describe('modo de exibição', () => {
    it('alterna para linhas, grava a escolha e a lista mostra as contagens em texto', async () => {
      await abrir();
      const botoesModo = screen
        .getAllByRole('button')
        .filter(b => b.className.includes('px-3 py-2.5'));

      fireEvent.click(botoesModo[1]);

      expect(localStorage.getItem('projetos_view')).toBe('list');
      expect(screen.getByText('2 membros')).toBeInTheDocument();
      expect(screen.getByText('3 tarefas')).toBeInTheDocument();
    });

    it('lembra o modo da última vez', async () => {
      localStorage.setItem('projetos_view', 'list');
      await abrir();

      expect(screen.getByText('2 membros')).toBeInTheDocument();
    });

    it('clicar na linha abre o projeto e os botões da linha não abrem', async () => {
      localStorage.setItem('projetos_view', 'list');
      await abrir();

      const linha = screen.getByText('Carro elétrico').closest('div.cursor-pointer') as HTMLElement;
      fireEvent.click(within(linha).getAllByRole('button')[0]);
      expect(mockNavigate).not.toHaveBeenCalled();

      fireEvent.click(linha);
      expect(mockNavigate).toHaveBeenCalledWith('/projetos/p1');
    });

    it('o botão "Abrir" do cartão vai para a página do projeto', async () => {
      await abrir();

      fireEvent.click(within(cartao('Carro elétrico')).getByRole('button', { name: /Abrir/ }));

      expect(mockNavigate).toHaveBeenCalledWith('/projetos/p1');
    });
  });

  describe('criar', () => {
    /** O modal aberto: os botões de tipo repetem o nome dos quadros da página, então a busca é dentro dele. */
    const modal = () => within(document.querySelector('div.fixed.inset-0') as HTMLElement);

    async function abrirFormulario(tipo: 'Projeto' | 'Atividade' | 'Pesquisa') {
      await abrir();
      fireEvent.click(screen.getByRole('button', { name: /Novo Registro/ }));
      fireEvent.click(modal().getByRole('button', { name: new RegExp(tipo) }));
    }

    it('a primeira etapa pede o tipo; a segunda mostra o formulário daquele tipo e dá para voltar', async () => {
      await abrir();

      fireEvent.click(screen.getByRole('button', { name: /Novo Registro/ }));
      expect(screen.getByText('Criar novo registro')).toBeInTheDocument();
      expect(screen.getByText('Selecione o tipo para os campos corretos')).toBeInTheDocument();

      fireEvent.click(modal().getByRole('button', { name: /Pesquisa/ }));
      expect(screen.getByPlaceholderText('Nome da Pesquisa *')).toBeInTheDocument();
      expect(screen.getByText('Orientador(a)')).toBeInTheDocument();

      const voltar = screen
        .getAllByRole('button')
        .find(b => b.querySelector('svg.lucide-arrow-left')) as HTMLElement;
      fireEvent.click(voltar);
      expect(screen.getByText('Criar novo registro')).toBeInTheDocument();
    });

    it('atividade só tem o prazo: sem início, horas, revisor nem status', async () => {
      await abrirFormulario('Atividade');

      // Dentro do modal: os cartões da página também falam em "Revisor"
      expect(modal().getByText('Prazo')).toBeInTheDocument();
      expect(modal().queryByText('Início')).not.toBeInTheDocument();
      expect(modal().queryByText('Horas estimadas')).not.toBeInTheDocument();
      expect(modal().queryByText(/Revisor/)).not.toBeInTheDocument();
      expect(modal().queryByText('Status')).not.toBeInTheDocument();
    });

    it('cria o projeto e já coloca na agenda o prazo e o início', async () => {
      await abrirFormulario('Projeto');
      fireEvent.change(screen.getByPlaceholderText('Nome do Projeto *'), {
        target: { value: 'Moto elétrica' },
      });
      const [inicio, prazo] = Array.from(
        document.querySelectorAll('input[type="date"]'),
      ) as HTMLInputElement[];
      fireEvent.change(inicio, { target: { value: '2026-02-01' } });
      fireEvent.change(prazo, { target: { value: '2026-12-20' } });
      fireEvent.change(screen.getByPlaceholderText('Ex: 40'), { target: { value: '80.5' } });
      fireEvent.change(screen.getByDisplayValue('Sem revisor'), { target: { value: 'u-prof' } });
      fireEvent.click(screen.getByRole('button', { name: /Criar Projeto/ }));

      expect(await screen.findByText('🚀 Criado e adicionado à agenda! 📅')).toBeInTheDocument();
      const insert = fakeSupabase.callsTo('projects', 'insert')[0];
      expect(insert.payload).toMatchObject({
        title: 'Moto elétrica',
        type: 'projeto',
        status: 'ativo',
        priority: 'media',
        start_date: '2026-02-01',
        end_date: '2026-12-20',
        estimated_hours: 80.5,
        reviewer_id: 'u-prof',
        reviewer_name: 'Profa. Marta',
        created_by: 'u-me',
        created_by_name: 'Lucas',
      });
      const eventos = fakeSupabase.callsTo('events', 'insert')[0].payload as {
        title: string;
        event_type: string;
      }[];
      expect(eventos.map(e => [e.title, e.event_type])).toEqual([
        ['Moto elétrica', 'entrega_projeto'],
        ['Início: Moto elétrica', 'atividade'],
      ]);
      expect(logAudit).toHaveBeenCalledWith('Criou projeto', '🚀 Moto elétrica', 'project', 'novo');
      expect(screen.queryByText('Criar novo registro')).not.toBeInTheDocument();
    });

    it('sem datas não mexe na agenda e o aviso é o de projeto criado', async () => {
      await abrirFormulario('Atividade');
      fireEvent.change(screen.getByPlaceholderText('Nome da Atividade *'), {
        target: { value: 'Treino de solda' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Criar Atividade/ }));

      expect(await screen.findByText('⚡ Atividade criado com sucesso!')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('events', 'insert')).toHaveLength(0);
    });

    it('nome curto demais não grava e mostra o motivo', async () => {
      await abrirFormulario('Projeto');
      fireEvent.change(screen.getByPlaceholderText('Nome do Projeto *'), {
        target: { value: 'a' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Criar Projeto/ }));

      expect(
        await screen.findByText('O nome do projeto precisa ter pelo menos 2 caracteres.'),
      ).toBeInTheDocument();
      expect(fakeSupabase.callsTo('projects', 'insert')).toHaveLength(0);
    });

    it('erro do banco mostra o aviso e mantém o formulário aberto', async () => {
      fakeSupabase.setTable('projects', call =>
        call.op === 'select' ? { data: PROJETOS } : { error: { message: 'permissão negada' } },
      );
      await abrirFormulario('Projeto');
      fireEvent.change(screen.getByPlaceholderText('Nome do Projeto *'), {
        target: { value: 'Moto' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Criar Projeto/ }));

      expect(await screen.findByText('⚡ Curto-circuito! permissão negada')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Nome do Projeto *')).toBeInTheDocument();
      expect(logAudit).not.toHaveBeenCalled();
    });

    it('o rascunho fica salvo no navegador e a tecla Esc fecha o modal', async () => {
      await abrirFormulario('Projeto');
      fireEvent.change(screen.getByPlaceholderText('Nome do Projeto *'), {
        target: { value: 'Rascunho' },
      });
      expect(JSON.parse(localStorage.getItem('projeto_rascunho') ?? '{}').title).toBe('Rascunho');

      fireEvent.keyDown(window, { key: 'Escape' });

      await waitFor(() =>
        expect(screen.queryByPlaceholderText('Nome do Projeto *')).not.toBeInTheDocument(),
      );
    });

    it('"Novo Registro" sempre começa um rascunho limpo na etapa do tipo', async () => {
      await abrirFormulario('Projeto');
      fireEvent.change(screen.getByPlaceholderText('Nome do Projeto *'), {
        target: { value: 'Rascunho' },
      });
      fireEvent.keyDown(window, { key: 'Escape' });
      await waitFor(() =>
        expect(screen.queryByPlaceholderText('Nome do Projeto *')).not.toBeInTheDocument(),
      );

      fireEvent.click(screen.getByRole('button', { name: /Novo Registro/ }));
      expect(screen.getByText('Criar novo registro')).toBeInTheDocument();
      fireEvent.click(modal().getByRole('button', { name: /Projeto/ }));

      expect(screen.getByPlaceholderText('Nome do Projeto *')).toHaveValue('');
    });
  });

  describe('editar, clonar e apagar', () => {
    it('edita: abre com os dados, grava os campos novos e avisa', async () => {
      await abrir();

      fireEvent.click(within(cartao('Carro elétrico')).getByTitle('Editar'));
      expect(screen.getByDisplayValue('Carro elétrico')).toBeInTheDocument();
      expect(screen.getByDisplayValue('120')).toBeInTheDocument();
      fireEvent.change(screen.getByDisplayValue('Carro elétrico'), {
        target: { value: 'Carro elétrico v2' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Salvar Alterações/ }));

      expect(await screen.findByText('Atualizado! ⚡')).toBeInTheDocument();
      const update = fakeSupabase.callsTo('projects', 'update')[0];
      expect(update.payload).toMatchObject({
        title: 'Carro elétrico v2',
        estimated_hours: 120,
        reviewer_id: 'u-prof',
        start_date: '2026-01-10',
      });
      expect(update.filters).toContainEqual(['eq', 'id', 'p1']);
      expect(logAudit).toHaveBeenCalledWith('Editou projeto', 'Carro elétrico v2', 'project', 'p1');
      expect(screen.queryByDisplayValue('Carro elétrico v2')).not.toBeInTheDocument();
    });

    it('não deixa salvar sem título', async () => {
      await abrir();
      fireEvent.click(within(cartao('Carro elétrico')).getByTitle('Editar'));

      fireEvent.change(screen.getByDisplayValue('Carro elétrico'), { target: { value: '' } });

      expect(screen.getByRole('button', { name: /Salvar Alterações/ })).toBeDisabled();
    });

    it('clona: cópia com "(cópia)" no título, status ativo e o resto igual', async () => {
      await abrir();

      fireEvent.click(within(cartao('Workshop de solda')).getByTitle('Clonar'));

      expect(await screen.findByText('Clonado! 📋')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('projects', 'insert')[0].payload).toMatchObject({
        title: 'Workshop de solda (cópia)',
        type: 'atividade',
        status: 'ativo',
        priority: 'baixa',
        end_date: '2026-11-20',
        created_by: 'u-me',
        created_by_name: 'Lucas',
      });
      expect(logAudit).toHaveBeenCalledWith(
        'Clonou projeto',
        'Workshop de solda',
        'project',
        'novo',
      );
    });

    it('apaga depois da confirmação e registra a auditoria', async () => {
      await abrir();

      fireEvent.click(within(cartao('Artigo de baterias')).getByTitle('Apagar'));
      expect(fakeSupabase.callsTo('projects', 'delete')).toHaveLength(0);
      expect(
        screen.getByText(
          'Isso apaga o projeto, tarefas, comentários e arquivos. Não dá pra desfazer!',
        ),
      ).toBeInTheDocument();
      // Os cartões também têm botões com title "Apagar": o de confirmar está no modal
      fireEvent.click(
        within(document.querySelector('div.fixed.inset-0') as HTMLElement).getByRole('button', {
          name: 'Apagar',
        }),
      );

      expect(await screen.findByText('Registro removido.')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('projects', 'delete')[0].filters).toContainEqual([
        'eq',
        'id',
        'p3',
      ]);
      expect(logAudit).toHaveBeenCalledWith('Apagou projeto', 'ID: p3', 'project', 'p3');
    });

    it('conta pendente só consulta: sem criar, editar, clonar nem apagar', async () => {
      await abrir('public');

      expect(screen.queryByRole('button', { name: /Novo Registro/ })).not.toBeInTheDocument();
      expect(screen.queryByTitle('Editar')).not.toBeInTheDocument();
      expect(screen.queryByTitle('Clonar')).not.toBeInTheDocument();
      expect(screen.queryByTitle('Apagar')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Exportar PDF' })).toBeInTheDocument();
    });
  });

  it('exporta o PDF com uma linha por projeto: tipo, status, tarefas concluídas e início', async () => {
    await abrir();

    fireEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    expect(mockAutoTable).toHaveBeenCalledTimes(1);
    const opcoes = mockAutoTable.mock.calls[0][1] as { head: string[][]; body: string[][] };
    expect(opcoes.head).toEqual([['Título', 'Tipo', 'Status', 'Prioridade', 'Tarefas', 'Início']]);
    const linhaCarro = opcoes.body.find(linha => linha[0] === 'Carro elétrico') as string[];
    expect([linhaCarro[1], linhaCarro[2], linhaCarro[3].trim(), linhaCarro[4]]).toEqual([
      'Projeto',
      'Ativo',
      'Alta',
      '2/3',
    ]);
    expect(linhaCarro[5]).toBe(new Date(2026, 0, 10).toLocaleDateString('pt-BR'));
    const linhaSolda = opcoes.body.find(linha => linha[0] === 'Workshop de solda') as string[];
    expect([linhaSolda[1], linhaSolda[4], linhaSolda[5]]).toEqual(['Atividade', '0/0', '—']);
    expect(docCalls.saved[0]).toMatch(/^ohmega-projetos-\d{4}-\d{2}-\d{2}\.pdf$/);
    expect(await screen.findByText('PDF exportado! 📄')).toBeInTheDocument();
  });

  it('lista vazia: convida a criar (quem pode) ou avisa que não há nada', async () => {
    fakeSupabase.setTable('projects', { data: [] });
    await abrir('member');

    expect(screen.getByText('Nenhum registro encontrado')).toBeInTheDocument();
    expect(screen.getByText(/Novo Registro/, { selector: 'span.font-bold' })).toBeInTheDocument();
  });
});
