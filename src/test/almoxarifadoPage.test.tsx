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
vi.mock('jspdf', () => ({ default: vi.fn() }));
vi.mock('jspdf-autotable', () => ({ default: vi.fn() }));
// O modal de importação tem os próprios testes: aqui só importa que a página o abre e recarrega.
vi.mock('../components/AlmoxarifadoImportModal', async () => {
  const { createElement } = await import('react');
  return {
    default: (props: { onClose: () => void; onImported: () => void }) =>
      createElement(
        'div',
        { role: 'dialog', 'aria-label': 'Importação' },
        createElement('button', { onClick: props.onImported }, 'concluir importação'),
        createElement('button', { onClick: props.onClose }, 'fechar importação'),
      ),
  };
});

import Almoxarifado from '../pages/Almoxarifado';
import { logAudit } from '../lib/audit';
import { exportToCSV } from '../lib/csv';
import { fakeSupabase } from './fakeSupabase';
import { makeProfile, renderPage, testAuth } from './pageTestUtils';

function item(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    name: `Item ${id}`,
    description: null,
    quantity: 5,
    location: null,
    state: 'disponivel',
    photo_url: null,
    borrowed_by: null,
    created_at: '2026-12-01T12:00:00Z',
    updated_at: null,
    ...overrides,
  };
}

const ITENS = [
  item('i1', { name: 'Multímetro', description: 'Fluke 117', quantity: 2, location: 'Gaveta 3' }),
  item('i2', { name: 'Ferro de solda', quantity: 1, state: 'em_uso', borrowed_by: 'u-me' }),
  item('i3', {
    name: 'Cabo USB',
    description: 'Cabo tipo C',
    quantity: 0,
    state: 'danificado',
    location: 'Armário',
  }),
  item('i4', {
    name: 'Protoboard',
    quantity: 10,
    location: 'Prateleira',
    photo_url: 'https://fotos.test/proto.png',
  }),
  item('i5', { name: 'Osciloscópio', quantity: 3, state: 'em_uso', borrowed_by: 'u-outra' }),
];

function botoesDe(nome: string) {
  const card = screen.getByText(nome).closest('div.rounded-2xl') as HTMLElement;
  return within(card).getAllByRole('button');
}

async function abrir(role: 'member' | 'public' = 'member') {
  testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas', role });
  renderPage(<Almoxarifado />);
  await screen.findByRole('heading', { name: 'Almoxarifado' });
}

describe('página Almoxarifado', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fakeSupabase.reset();
    fakeSupabase.setTable('inventory_items', call => (call.op === 'select' ? { data: ITENS } : {}));
    testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas', role: 'member' });
  });

  it('mostra o carregamento e depois os itens com estado, quantidade e local', async () => {
    renderPage(<Almoxarifado />);
    expect(screen.getByText('Verificando o estoque de elétrons...')).toBeInTheDocument();

    expect(await screen.findByText('Protoboard')).toBeInTheDocument();
    expect(screen.getByText('Fluke 117')).toBeInTheDocument();
    expect(screen.getByText('Gaveta 3')).toBeInTheDocument();
    expect(screen.getByText('Qtd: 10')).toBeInTheDocument();
    expect(screen.getByAltText('Protoboard')).toHaveAttribute(
      'src',
      'https://fotos.test/proto.png',
    );
  });

  it('pede só as colunas usadas, do mais novo para o mais antigo', async () => {
    await abrir();

    const lista = fakeSupabase.callsTo('inventory_items', 'select')[0];
    expect(lista.columns).not.toContain('*');
    expect(lista.columns).toContain('photo_url');
    expect(lista.filters).toContainEqual(['order', 'created_at', { ascending: false }]);
  });

  it('conta os itens por estado e filtra ao clicar no quadro (clicar de novo tira o filtro)', async () => {
    await abrir();
    const valorDe = (label: string) =>
      screen.getAllByText(label).find(el => el.tagName === 'P')?.previousElementSibling
        ?.textContent;
    expect(valorDe('Disponível')).toBe('2');
    expect(valorDe('Em Uso')).toBe('2');
    expect(valorDe('Danificado')).toBe('1');
    expect(valorDe('Descartado')).toBe('0');

    fireEvent.click(
      screen.getAllByText('Danificado').find(el => el.tagName === 'P') as HTMLElement,
    );
    expect(screen.getByText('Cabo USB')).toBeInTheDocument();
    expect(screen.queryByText('Protoboard')).not.toBeInTheDocument();

    fireEvent.click(
      screen.getAllByText('Danificado').find(el => el.tagName === 'P') as HTMLElement,
    );
    expect(screen.getByText('Protoboard')).toBeInTheDocument();
  });

  it('avisa do estoque baixo: só disponíveis com 1 ou 2 unidades', async () => {
    await abrir();

    expect(screen.getByText('Estoque baixo (1 item)')).toBeInTheDocument();
    expect(screen.getByText('Multímetro (2 restantes)')).toBeInTheDocument();
    // O ferro de solda tem 1 unidade, mas está em uso; o cabo está sem estoque
    expect(screen.queryByText(/Ferro de solda \(/)).not.toBeInTheDocument();
  });

  it('a busca olha o nome, a descrição e a localização', async () => {
    await abrir();
    const busca = screen.getByPlaceholderText('Buscar por nome, descrição ou localização...');

    fireEvent.change(busca, { target: { value: 'fluke' } });
    expect(screen.getByText('Multímetro')).toBeInTheDocument();
    expect(screen.queryByText('Protoboard')).not.toBeInTheDocument();

    fireEvent.change(busca, { target: { value: 'armário' } });
    expect(screen.getByText('Cabo USB')).toBeInTheDocument();

    fireEvent.change(busca, { target: { value: 'zzz' } });
    expect(screen.getByText('Almoxarifado vazio')).toBeInTheDocument();
  });

  it('cadastra um item: grava, entra no topo da lista e registra a auditoria', async () => {
    fakeSupabase.setTable('inventory_items', call => {
      if (call.op === 'select') return { data: ITENS };
      return {
        data: item('novo', { name: 'Osciloscópio USB', quantity: 4, location: 'Bancada 1' }),
      };
    });
    await abrir();

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Item' }));
    fireEvent.change(screen.getByPlaceholderText('Nome do item *'), {
      target: { value: 'Osciloscópio USB' },
    });
    fireEvent.change(screen.getByDisplayValue('1'), { target: { value: '4' } });
    fireEvent.change(screen.getByPlaceholderText('Ex: Gaveta 3'), {
      target: { value: 'Bancada 1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Item 📦' }));

    expect(await screen.findByText('Peça catalogada no circuito! 📦')).toBeInTheDocument();
    const insert = fakeSupabase.callsTo('inventory_items', 'insert')[0];
    expect(insert.payload).toEqual({
      name: 'Osciloscópio USB',
      description: null,
      quantity: 4,
      location: 'Bancada 1',
      state: 'disponivel',
      photo_url: null,
      created_by: 'u-me',
    });
    expect(screen.getByText('Osciloscópio USB')).toBeInTheDocument();
    expect(logAudit).toHaveBeenCalledWith(
      'Adicionou item',
      'Item: Osciloscópio USB',
      'inventory',
      'novo',
    );
    expect(screen.queryByPlaceholderText('Nome do item *')).not.toBeInTheDocument();
  });

  it('nome curto demais não grava e mostra o motivo', async () => {
    await abrir();

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Item' }));
    fireEvent.change(screen.getByPlaceholderText('Nome do item *'), { target: { value: 'a' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Item 📦' }));

    expect(
      await screen.findByText('O nome precisa ter pelo menos 2 caracteres.'),
    ).toBeInTheDocument();
    expect(fakeSupabase.callsTo('inventory_items', 'insert')).toHaveLength(0);
  });

  it('edita um item: a lista muda na hora e o banco recebe os campos novos', async () => {
    let liberar!: () => void;
    const segurar = new Promise<void>(resolve => {
      liberar = resolve;
    });
    fakeSupabase.setTable('inventory_items', async call => {
      if (call.op === 'update') {
        await segurar;
        return {};
      }
      return { data: ITENS };
    });
    await abrir();

    fireEvent.click(botoesDe('Multímetro')[1]);
    expect(screen.getByText('✏️ Editar Item')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Fluke 117')).toBeInTheDocument();
    fireEvent.change(screen.getByDisplayValue('Multímetro'), {
      target: { value: 'Multímetro Pro' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Alterações ✏️' }));

    // O servidor ainda não respondeu e a tela já mostra o nome novo
    expect(await screen.findByText('Multímetro Pro')).toBeInTheDocument();
    expect(screen.queryByText('Circuito atualizado! ✏️')).not.toBeInTheDocument();

    liberar();
    expect(await screen.findByText('Circuito atualizado! ✏️')).toBeInTheDocument();
    const update = fakeSupabase.callsTo('inventory_items', 'update')[0];
    expect(update.payload).toMatchObject({
      name: 'Multímetro Pro',
      description: 'Fluke 117',
      quantity: 2,
      location: 'Gaveta 3',
      state: 'disponivel',
      photo_url: null,
    });
    expect(update.filters).toContainEqual(['eq', 'id', 'i1']);
    expect(logAudit).toHaveBeenCalledWith('Editou item', 'Item: Multímetro Pro', 'inventory', 'i1');
  });

  it('se o banco recusar a edição, mostra o erro e volta a lista como estava', async () => {
    fakeSupabase.setTable('inventory_items', call =>
      call.op === 'update' ? { error: { message: 'sem permissão' } } : { data: ITENS },
    );
    await abrir();

    fireEvent.click(botoesDe('Multímetro')[1]);
    fireEvent.change(screen.getByDisplayValue('Multímetro'), {
      target: { value: 'Multímetro Pro' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Alterações ✏️' }));

    expect(await screen.findByText(/Detalhe técnico: sem permissão/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Multímetro Pro')).not.toBeInTheDocument());
    expect(screen.getByText('Multímetro')).toBeInTheDocument();
    expect(logAudit).not.toHaveBeenCalled();
  });

  it('apaga um item depois da confirmação', async () => {
    await abrir();

    const botoes = botoesDe('Cabo USB');
    fireEvent.click(botoes[botoes.length - 1]);
    expect(fakeSupabase.callsTo('inventory_items', 'delete')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Remover' }));

    expect(await screen.findByText('Item removido.')).toBeInTheDocument();
    expect(screen.queryByText('Cabo USB')).not.toBeInTheDocument();
    expect(fakeSupabase.callsTo('inventory_items', 'delete')[0].filters).toContainEqual([
      'eq',
      'id',
      'i3',
    ]);
    expect(logAudit).toHaveBeenCalledWith('Removeu item', 'Item: Cabo USB', 'inventory', 'i3');
  });

  it('se o banco recusar apagar, o item volta para a lista', async () => {
    fakeSupabase.setTable('inventory_items', call =>
      call.op === 'delete' ? { error: { message: 'bloqueado' } } : { data: ITENS },
    );
    await abrir();

    const botoes = botoesDe('Cabo USB');
    fireEvent.click(botoes[botoes.length - 1]);
    fireEvent.click(screen.getByRole('button', { name: 'Remover' }));

    expect(await screen.findByText('Erro ao remover item.')).toBeInTheDocument();
    expect(screen.getByText('Cabo USB')).toBeInTheDocument();
    expect(logAudit).not.toHaveBeenCalled();
  });

  describe('empréstimo', () => {
    it('"Pegar" muda o item para em uso, registra no histórico e libera o "Devolver"', async () => {
      await abrir();

      fireEvent.click(
        within(screen.getByText('Multímetro').closest('div.rounded-2xl') as HTMLElement).getByRole(
          'button',
          { name: 'Pegar' },
        ),
      );

      expect(await screen.findByText('Item emprestado para você! ✋')).toBeInTheDocument();
      const update = fakeSupabase.callsTo('inventory_items', 'update')[0];
      expect(update.payload).toMatchObject({ state: 'em_uso', borrowed_by: 'u-me' });
      expect((update.payload as { borrowed_at: string }).borrowed_at).toMatch(
        /^\d{4}-\d{2}-\d{2}T/,
      );
      expect(fakeSupabase.callsTo('inventory_loans', 'insert')[0].payload).toEqual({
        item_id: 'i1',
        user_id: 'u-me',
        user_name: 'Lucas',
        action: 'emprestimo',
      });
      const card = screen.getByText('Multímetro').closest('div.rounded-2xl') as HTMLElement;
      expect(within(card).getByText('Em Uso')).toBeInTheDocument();
      expect(within(card).getByRole('button', { name: 'Devolver' })).toBeInTheDocument();
    });

    it('"Devolver" só aparece para quem pegou o item e volta o estado para disponível', async () => {
      await abrir();
      // O ferro de solda está comigo; o osciloscópio está com outra pessoa
      expect(
        within(
          screen.getByText('Osciloscópio').closest('div.rounded-2xl') as HTMLElement,
        ).queryByRole('button', { name: 'Devolver' }),
      ).not.toBeInTheDocument();

      fireEvent.click(
        within(
          screen.getByText('Ferro de solda').closest('div.rounded-2xl') as HTMLElement,
        ).getByRole('button', { name: 'Devolver' }),
      );

      expect(await screen.findByText('Item devolvido ao almoxarifado! 🙌')).toBeInTheDocument();
      const update = fakeSupabase.callsTo('inventory_items', 'update')[0];
      expect(update.payload).toEqual({ state: 'disponivel', borrowed_by: null, borrowed_at: null });
      expect(fakeSupabase.callsTo('inventory_loans', 'insert')[0].payload).toMatchObject({
        item_id: 'i2',
        action: 'devolucao',
      });
    });

    it('item sem estoque ou fora de "disponível" não tem o botão "Pegar"', async () => {
      await abrir();

      const todos = screen.getAllByRole('button', { name: 'Pegar' });
      // Disponíveis com estoque: Multímetro e Protoboard
      expect(todos).toHaveLength(2);
    });

    it('se o banco recusar, avisa e busca a lista de novo', async () => {
      fakeSupabase.setTable('inventory_items', call =>
        call.op === 'update' ? { error: { message: 'sem permissão' } } : { data: ITENS },
      );
      await abrir();
      const antes = fakeSupabase.callsTo('inventory_items', 'select').length;

      fireEvent.click(
        within(screen.getByText('Multímetro').closest('div.rounded-2xl') as HTMLElement).getByRole(
          'button',
          { name: 'Pegar' },
        ),
      );

      expect(
        await screen.findByText('Erro ao registrar empréstimo: sem permissão'),
      ).toBeInTheDocument();
      await waitFor(() =>
        expect(fakeSupabase.callsTo('inventory_items', 'select').length).toBeGreaterThan(antes),
      );
      expect(fakeSupabase.callsTo('inventory_loans', 'insert')).toHaveLength(0);
    });
  });

  describe('foto do item', () => {
    async function abrirModalNovo() {
      await abrir();
      fireEvent.click(screen.getByRole('button', { name: 'Adicionar Item' }));
      return screen
        .getByText('Adicionar Foto')
        .closest('label')
        ?.querySelector('input') as HTMLInputElement;
    }

    it('sobe a foto para o bucket e mostra a prévia', async () => {
      const input = await abrirModalNovo();
      const file = new File(['x'], 'peca.png', { type: 'image/png' });

      fireEvent.change(input, { target: { files: [file] } });

      const prévia = await screen.findByAltText('Item');
      expect(prévia.getAttribute('src')).toMatch(
        /^https:\/\/arquivos\.test\/project-files\/inventory\/\d+\.png$/,
      );
      expect(fakeSupabase.uploads).toHaveLength(1);
      expect(fakeSupabase.uploads[0]).toMatchObject({ bucket: 'project-files', file });
      expect(screen.getByText('Trocar Foto')).toBeInTheDocument();
    });

    it('se o envio falhar, avisa e o formulário continua utilizável', async () => {
      fakeSupabase.failUploadsWith({ message: 'arquivo grande demais' });
      const input = await abrirModalNovo();

      fireEvent.change(input, { target: { files: [new File(['x'], 'peca.png')] } });

      expect(
        await screen.findByText('Erro ao fazer upload da foto: arquivo grande demais'),
      ).toBeInTheDocument();
      expect(screen.queryByAltText('Item')).not.toBeInTheDocument();
      expect(screen.getByText('Adicionar Foto')).toBeInTheDocument();
    });

    it('a foto vai junto no cadastro', async () => {
      fakeSupabase.setTable('inventory_items', call =>
        call.op === 'select' ? { data: ITENS } : { data: item('novo', { name: 'Resistor' }) },
      );
      const input = await abrirModalNovo();
      fireEvent.change(input, { target: { files: [new File(['x'], 'r.jpg')] } });
      await screen.findByAltText('Item');
      fireEvent.change(screen.getByPlaceholderText('Nome do item *'), {
        target: { value: 'Resistor' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Adicionar Item 📦' }));

      await screen.findByText('Peça catalogada no circuito! 📦');
      expect(
        (fakeSupabase.callsTo('inventory_items', 'insert')[0].payload as { photo_url: string })
          .photo_url,
      ).toMatch(/inventory\/\d+\.jpg$/);
    });
  });

  it('exporta o inventário em CSV com o estado por extenso', async () => {
    await abrir();

    fireEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }));

    expect(exportToCSV).toHaveBeenCalledTimes(1);
    const [filename, headers, rows] = vi.mocked(exportToCSV).mock.calls[0];
    expect(filename).toMatch(/^inventario-ohmega-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(headers).toEqual([
      'Nome',
      'Descrição',
      'Quantidade',
      'Estado',
      'Localização',
      'Data de Cadastro',
    ]);
    expect(rows).toHaveLength(5);
    expect(rows[2]).toEqual([
      'Cabo USB',
      'Cabo tipo C',
      0,
      'Danificado',
      'Armário',
      new Date('2026-12-01T12:00:00Z').toLocaleDateString('pt-BR'),
    ]);
    expect(await screen.findByText('Inventário exportado! 📊')).toBeInTheDocument();
  });

  it('abre o modal de importação e recarrega a lista quando a importação termina', async () => {
    await abrir();
    const antes = fakeSupabase.callsTo('inventory_items', 'select').length;

    fireEvent.click(screen.getByRole('button', { name: 'Importar Planilha' }));
    fireEvent.click(screen.getByRole('button', { name: 'concluir importação' }));

    await waitFor(() =>
      expect(fakeSupabase.callsTo('inventory_items', 'select').length).toBeGreaterThan(antes),
    );
    fireEvent.click(screen.getByRole('button', { name: 'fechar importação' }));
    expect(screen.queryByRole('dialog', { name: 'Importação' })).not.toBeInTheDocument();
  });

  it('conta pendente só consulta: sem adicionar, importar nem mexer nos itens', async () => {
    await abrir('public');

    expect(screen.queryByRole('button', { name: 'Adicionar Item' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Importar Planilha' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pegar' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Exportar CSV' })).toBeInTheDocument();
  });

  it('almoxarifado vazio convida a adicionar o primeiro item', async () => {
    fakeSupabase.setTable('inventory_items', { data: [] });
    await abrir();

    expect(screen.getByText('Almoxarifado vazio')).toBeInTheDocument();
    expect(
      screen.getByText('Adicione o primeiro item clicando em "Adicionar Item".'),
    ).toBeInTheDocument();
  });

  it('erro ao carregar vira lista vazia, sem quebrar a tela', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    fakeSupabase.setTable('inventory_items', { data: null, error: { message: 'sem tabela' } });

    await abrir();

    expect(screen.getByText('Almoxarifado vazio')).toBeInTheDocument();
    warn.mockRestore();
  });
});
