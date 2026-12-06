import { describe, it, expect } from 'vitest';
import type {
  AtividadeProjeto,
  ComentarioProjeto,
  FormularioProjeto,
  FormularioTarefa,
  MembroProjeto,
  MudancaTarefa,
  ProjetoDetalhado,
  TarefaProjeto,
  UsuarioProjeto,
} from '../features/projeto-detalhe/types';
import {
  EMPTY_TASK_FORM,
  applyTaskChange,
  assignCargo,
  assignWholeTeam,
  availableUsers,
  buildProjectFields,
  buildTaskFields,
  checklistOf,
  checklistProgress,
  columnsFor,
  computedHoursByMember,
  daysUntilDeadline,
  deadlineLabel,
  deadlineTone,
  fileExtension,
  hoursProgress,
  isImageFile,
  isTaskOverdue,
  mergeComment,
  moveTargets,
  removeChecklistItem,
  shouldEmailAssignee,
  shouldNotifyAssignment,
  statusDotColor,
  summarizeProject,
  taskToForm,
  toggleAssignedUser,
  toggleChecklistItem,
  uploadPath,
} from '../features/projeto-detalhe/view';

function tarefa(overrides: Partial<TarefaProjeto> = {}): TarefaProjeto {
  return {
    id: 't1',
    project_id: 'p1',
    title: 'Montar o chassi',
    description: null,
    status: 'pendente',
    priority: null,
    assigned_to: null,
    assigned_to_name: null,
    assigned_users: null,
    assigned_cargo: null,
    estimated_hours: null,
    due_date: null,
    task_type: null,
    checklist: null,
    ...overrides,
  };
}

function projeto(overrides: Partial<ProjetoDetalhado> = {}): ProjetoDetalhado {
  return {
    id: 'p1',
    title: 'Carro elétrico',
    description: null,
    status: 'ativo',
    priority: null,
    start_date: null,
    end_date: null,
    estimated_hours: null,
    reviewer_id: null,
    reviewer_name: null,
    cover_color: null,
    created_by: 'u-me',
    created_by_name: 'Lucas',
    ...overrides,
  };
}

const USUARIOS: UsuarioProjeto[] = [
  { id: 'u-me', name: 'Lucas Souza', email: 'lucas@ohmega.dev', avatar_url: null },
  { id: 'u-ana', name: 'Ana Lima', email: 'ana@ohmega.dev', avatar_url: null },
  { id: 'u-bia', name: 'Bia Costa', email: 'bia@ohmega.dev', avatar_url: null },
];
const MEMBROS: MembroProjeto[] = [
  { id: 'm1', project_id: 'p1', user_id: 'u-me', role: 'lider' },
  { id: 'm2', project_id: 'p1', user_id: 'u-ana', role: 'membro' },
  { id: 'm3', project_id: 'p1', user_id: 'u-fantasma', role: 'auxiliar' },
];

describe('quadro de tarefas', () => {
  it('a coluna "Revisão" só existe quando o projeto tem revisor', () => {
    expect(columnsFor(null).map(c => c.key)).toEqual(['pendente', 'em_andamento', 'concluida']);
    expect(columnsFor('').map(c => c.key)).toEqual(['pendente', 'em_andamento', 'concluida']);
    expect(columnsFor('u-ana').map(c => c.key)).toEqual([
      'pendente',
      'em_andamento',
      'revisao',
      'concluida',
    ]);
  });

  it('os atalhos de mover levam às outras colunas, e a "Revisão" segue a mesma regra', () => {
    expect(moveTargets('pendente', null).map(c => c.key)).toEqual(['em_andamento', 'concluida']);
    expect(moveTargets('revisao', 'u-ana').map(c => c.key)).toEqual([
      'pendente',
      'em_andamento',
      'concluida',
    ]);
    expect(moveTargets('concluida', 'u-ana')).toHaveLength(3);
  });

  describe('isTaskOverdue', () => {
    const agora = new Date('2026-12-10T12:00:00Z');

    it('atrasada: prazo antes de agora e fora da coluna de concluídas', () => {
      expect(isTaskOverdue(tarefa({ due_date: '2026-12-09' }), 'pendente', agora)).toBe(true);
      expect(isTaskOverdue(tarefa({ due_date: '2026-12-09' }), 'concluida', agora)).toBe(false);
    });

    it('sem prazo ou com prazo no futuro não é atraso', () => {
      expect(isTaskOverdue(tarefa({ due_date: null }), 'pendente', agora)).toBe(false);
      expect(isTaskOverdue(tarefa({ due_date: '2026-12-20' }), 'pendente', agora)).toBe(false);
    });

    it('o prazo vale como meia-noite em UTC (o dia do prazo ainda conta como atraso depois do meio-dia)', () => {
      expect(isTaskOverdue(tarefa({ due_date: '2026-12-10' }), 'em_andamento', agora)).toBe(true);
    });
  });
});

describe('checklist', () => {
  const lista = [
    { id: 'a', text: 'Cortar', done: true },
    { id: 'b', text: 'Soldar', done: false },
  ];

  it('checklistOf devolve lista vazia quando a coluna vem nula ou em outro formato', () => {
    expect(checklistOf(tarefa({ checklist: lista }))).toBe(lista);
    expect(checklistOf(tarefa({ checklist: null }))).toEqual([]);
    expect(checklistOf({ checklist: 'texto' } as unknown as TarefaProjeto)).toEqual([]);
  });

  it('conta os itens feitos', () => {
    expect(checklistProgress(lista)).toEqual({ done: 1, total: 2 });
    expect(checklistProgress([])).toEqual({ done: 0, total: 0 });
  });

  it('marca e desmarca só o item pedido, sem alterar a lista original', () => {
    const nova = toggleChecklistItem(lista, 'b');
    expect(nova.map(c => c.done)).toEqual([true, true]);
    expect(lista[1].done).toBe(false);
    expect(toggleChecklistItem(nova, 'a').map(c => c.done)).toEqual([false, true]);
    expect(toggleChecklistItem(lista, 'inexistente')).toEqual(lista);
  });

  it('remove o item pedido', () => {
    expect(removeChecklistItem(lista, 'a')).toEqual([{ id: 'b', text: 'Soldar', done: false }]);
  });
});

describe('formulário de tarefa', () => {
  it('abre editando com os dados da tarefa e valor padrão nas colunas vazias', () => {
    expect(taskToForm(tarefa())).toEqual({
      title: 'Montar o chassi',
      description: '',
      priority: 'media',
      assigned_to: '',
      assigned_to_name: '',
      assigned_users: [],
      estimated_hours: '',
      due_date: '',
      task_type: 'tarefa',
      assigned_cargo: '',
      checklist: [],
    });
  });

  it('mantém o que a tarefa já tem e descarta JSON que não é lista', () => {
    const form = taskToForm(
      tarefa({
        description: 'Aço 1020',
        priority: 'alta',
        assigned_to: 'u-ana',
        assigned_to_name: 'Ana Lima',
        assigned_users: [{ id: 'u-ana', name: 'Ana Lima' }],
        estimated_hours: 3.5,
        due_date: '2026-12-20',
        task_type: 'bug',
        assigned_cargo: 'Mecânica',
        checklist: [{ id: 'a', text: 'Cortar', done: false }],
      }),
    );
    expect(form).toMatchObject({
      description: 'Aço 1020',
      priority: 'alta',
      assigned_users: [{ id: 'u-ana', name: 'Ana Lima' }],
      estimated_hours: 3.5,
      due_date: '2026-12-20',
      task_type: 'bug',
      assigned_cargo: 'Mecânica',
    });
    const torta = taskToForm({
      ...tarefa(),
      assigned_users: 'x',
      checklist: {},
    } as unknown as TarefaProjeto);
    expect(torta.assigned_users).toEqual([]);
    expect(torta.checklist).toEqual([]);
  });

  describe('responsáveis', () => {
    const comCargo: FormularioTarefa = {
      ...EMPTY_TASK_FORM,
      assigned_to: 'u-bia',
      assigned_to_name: 'Bia Costa',
      assigned_cargo: 'Elétrica',
    };

    it('marcar uma pessoa limpa o responsável único e o cargo', () => {
      const form = toggleAssignedUser(comCargo, { id: 'u-ana', name: 'Ana Lima' });
      expect(form.assigned_users).toEqual([{ id: 'u-ana', name: 'Ana Lima' }]);
      expect(form.assigned_to).toBe('');
      expect(form.assigned_to_name).toBe('');
      expect(form.assigned_cargo).toBe('');
    });

    it('guarda só id e nome, mesmo quando recebe a conta inteira', () => {
      const form = toggleAssignedUser(EMPTY_TASK_FORM, USUARIOS[1]);
      expect(form.assigned_users).toEqual([{ id: 'u-ana', name: 'Ana Lima' }]);
    });

    it('marcar de novo desmarca, e os outros ficam', () => {
      const dois = toggleAssignedUser(
        toggleAssignedUser(EMPTY_TASK_FORM, { id: 'u-ana', name: 'Ana Lima' }),
        { id: 'u-bia', name: 'Bia Costa' },
      );
      expect(dois.assigned_users.map(u => u.id)).toEqual(['u-ana', 'u-bia']);
      expect(toggleAssignedUser(dois, { id: 'u-ana', name: 'Ana Lima' }).assigned_users).toEqual([
        { id: 'u-bia', name: 'Bia Costa' },
      ]);
    });

    it('"Equipe Toda" pega os membros que têm conta e ignora os que não têm', () => {
      const form = assignWholeTeam(comCargo, MEMBROS, USUARIOS);
      expect(form.assigned_users).toEqual([
        { id: 'u-me', name: 'Lucas Souza' },
        { id: 'u-ana', name: 'Ana Lima' },
      ]);
      expect(form.assigned_to).toBe('');
      expect(form.assigned_cargo).toBe('');
    });

    it('atribuir a um cargo limpa a pessoa e a lista de pessoas', () => {
      const form = assignCargo(
        { ...comCargo, assigned_users: [{ id: 'u-ana', name: 'Ana Lima' }] },
        'Mecânica',
      );
      expect(form.assigned_cargo).toBe('Mecânica');
      expect(form.assigned_to).toBe('');
      expect(form.assigned_users).toEqual([]);
    });
  });

  describe('buildTaskFields', () => {
    it('campos vazios viram null e as horas viram número', () => {
      expect(
        buildTaskFields({ ...EMPTY_TASK_FORM, title: 'Soldar', estimated_hours: '2.5' }, USUARIOS),
      ).toEqual({
        title: 'Soldar',
        description: null,
        priority: 'media',
        assigned_to: null,
        assigned_to_name: null,
        assigned_users: [],
        assigned_cargo: null,
        estimated_hours: 2.5,
        due_date: null,
        task_type: 'tarefa',
        checklist: [],
      });
    });

    it('o nome do responsável vem da conta; sem conta, do que já estava no formulário', () => {
      const comConta = buildTaskFields(
        { ...EMPTY_TASK_FORM, title: 'x', assigned_to: 'u-ana', assigned_to_name: 'Nome velho' },
        USUARIOS,
      );
      expect(comConta.assigned_to).toBe('u-ana');
      expect(comConta.assigned_to_name).toBe('Ana Lima');

      const semConta = buildTaskFields(
        { ...EMPTY_TASK_FORM, title: 'x', assigned_to: 'u-sumiu', assigned_to_name: 'Nome velho' },
        USUARIOS,
      );
      expect(semConta.assigned_to_name).toBe('Nome velho');
    });

    it('horas aceitam número do banco e zero vira null', () => {
      expect(
        buildTaskFields({ ...EMPTY_TASK_FORM, estimated_hours: 4 }, USUARIOS).estimated_hours,
      ).toBe(4);
      expect(
        buildTaskFields({ ...EMPTY_TASK_FORM, estimated_hours: 0 }, USUARIOS).estimated_hours,
      ).toBeNull();
    });
  });

  it('só avisa por e-mail com e-mail configurado e quando a tarefa é de outra pessoa', () => {
    expect(shouldEmailAssignee(true, 'u-ana', 'u-me')).toBe(true);
    expect(shouldEmailAssignee(false, 'u-ana', 'u-me')).toBe(false);
    expect(shouldEmailAssignee(true, '', 'u-me')).toBe(false);
    expect(shouldEmailAssignee(true, 'u-me', 'u-me')).toBe(false);
    expect(shouldEmailAssignee(true, 'u-ana', undefined)).toBe(true);
  });
});

describe('edição do projeto', () => {
  const form: FormularioProjeto = { ...projeto({ title: 'Novo nome' }) };

  it('vazio vira null e o resto vai como está', () => {
    expect(buildProjectFields(form, USUARIOS)).toEqual({
      title: 'Novo nome',
      description: null,
      status: 'ativo',
      priority: null,
      start_date: null,
      end_date: null,
      estimated_hours: null,
      reviewer_id: null,
      reviewer_name: null,
      cover_color: null,
    });
  });

  it('a descrição vazia fica como texto vazio (só os outros campos viram null)', () => {
    expect(buildProjectFields({ ...form, description: '' }, USUARIOS).description).toBe('');
  });

  it('o nome do revisor vem da conta escolhida; sem conta, do nome que já estava', () => {
    expect(
      buildProjectFields({ ...form, reviewer_id: 'u-ana', reviewer_name: 'Velho' }, USUARIOS)
        .reviewer_name,
    ).toBe('Ana Lima');
    expect(
      buildProjectFields({ ...form, reviewer_id: 'u-sumiu', reviewer_name: 'Velho' }, USUARIOS)
        .reviewer_name,
    ).toBe('Velho');
    expect(
      buildProjectFields({ ...form, reviewer_id: '', reviewer_name: 'Velho' }, USUARIOS),
    ).toMatchObject({ reviewer_id: null, reviewer_name: 'Velho' });
  });

  it('as horas digitadas seguem como vieram, e vazio vira null', () => {
    expect(buildProjectFields({ ...form, estimated_hours: '40' }, USUARIOS).estimated_hours).toBe(
      '40',
    );
    expect(
      buildProjectFields({ ...form, estimated_hours: '' }, USUARIOS).estimated_hours,
    ).toBeNull();
  });

  it('a lista de quem pode entrar no projeto tira os que já são membros', () => {
    expect(availableUsers(USUARIOS, MEMBROS).map(u => u.id)).toEqual(['u-bia']);
  });
});

describe('prazo do projeto', () => {
  const agora = new Date('2026-12-10T12:00:00').getTime();

  it('sem data de fim não há prazo', () => {
    expect(daysUntilDeadline(null, agora)).toBeNull();
    expect(daysUntilDeadline(undefined, agora)).toBeNull();
    expect(daysUntilDeadline('', agora)).toBeNull();
  });

  it('conta até o fim do dia do prazo, arredondando para cima', () => {
    expect(daysUntilDeadline('2026-12-10', agora)).toBe(1);
    expect(daysUntilDeadline('2026-12-17', agora)).toBe(8);
    expect(daysUntilDeadline('2026-12-01', agora)).toBe(-8);
  });

  it('comportamento antigo: um prazo que acabou há menos de 24 h ainda diz "Vence hoje!"', () => {
    // O fim do dia 9 foi há 12 h: a conta dá -0.5 e o arredondamento para cima dá -0 (que é == 0)
    const dias = daysUntilDeadline('2026-12-09', agora) as number;
    expect(dias === 0).toBe(true);
    expect(deadlineLabel(dias)).toBe('Vence hoje!');
    expect(deadlineTone(dias)).toBe('soon');
  });

  it('o texto da etiqueta', () => {
    expect(deadlineLabel(-3)).toBe('Atrasado 3d');
    expect(deadlineLabel(0)).toBe('Vence hoje!');
    expect(deadlineLabel(1)).toBe('1d restantes');
    expect(deadlineLabel(30)).toBe('30d restantes');
  });

  it('o tom muda no atraso e na última semana', () => {
    expect(deadlineTone(-1)).toBe('late');
    expect(deadlineTone(0)).toBe('soon');
    expect(deadlineTone(7)).toBe('soon');
    expect(deadlineTone(8)).toBe('ok');
  });
});

describe('cabeçalho', () => {
  it('a cor do ponto do status', () => {
    expect(statusDotColor('ativo')).toBe('#00FFA3');
    expect(statusDotColor('andamento')).toBe('#00FFA3');
    expect(statusDotColor('pausado')).toBe('#FBBF24');
    expect(statusDotColor('concluido')).toBe('#60A5FA');
    expect(statusDotColor('cancelado')).toBe('#F87171');
    expect(statusDotColor(null)).toBe('#F87171');
  });

  describe('horas registradas por pessoa', () => {
    const atividades: AtividadeProjeto[] = [
      { id: 'a1', user_id: 'u-me', hours_spent: 2, participant_users: null },
      { id: 'a2', user_id: 'u-me', hours_spent: 3, participant_users: [] },
      {
        id: 'a3',
        user_id: 'u-me',
        hours_spent: 4,
        participant_users: [{ id: 'u-ana', name: 'Ana Lima' }],
      },
      { id: 'a4', user_id: 'u-ana', hours_spent: null, participant_users: null },
    ];

    it('sem participantes, vale quem registrou; com participantes, vale a lista', () => {
      expect(computedHoursByMember(atividades, 'u-me')).toBe(5);
      expect(computedHoursByMember(atividades, 'u-ana')).toBe(4);
      expect(computedHoursByMember(atividades, 'u-bia')).toBe(0);
    });
  });

  describe('summarizeProject', () => {
    const agora = new Date('2026-12-10T12:00:00').getTime();
    const tarefas = [
      tarefa({ id: 't1', status: 'concluida', estimated_hours: 2 }),
      tarefa({ id: 't2', status: 'em_andamento', estimated_hours: 3 }),
      tarefa({ id: 't3', status: 'pendente' }),
      tarefa({ id: 't4', status: 'concluida', estimated_hours: null }),
    ];
    const atividades: AtividadeProjeto[] = [
      { id: 'a1', user_id: 'u-me', hours_spent: 1.5, participant_users: null },
      { id: 'a2', user_id: 'u-ana', hours_spent: null, participant_users: null },
      { id: 'a3', user_id: 'u-ana', hours_spent: 2, participant_users: null },
    ];

    it('conta tarefas, horas e prazo', () => {
      expect(
        summarizeProject(
          projeto({ estimated_hours: 10, end_date: '2026-12-20' }),
          tarefas,
          atividades,
          agora,
        ),
      ).toEqual({
        completedTasks: 2,
        pct: 50,
        inProgress: 1,
        totalComputedHours: 3.5,
        totalEstimatedHours: 15,
        daysRemaining: 11,
      });
    });

    it('sem tarefas o percentual é zero, sem horas o total é zero e sem projeto não há prazo', () => {
      expect(summarizeProject(null, [], [], agora)).toEqual({
        completedTasks: 0,
        pct: 0,
        inProgress: 0,
        totalComputedHours: 0,
        totalEstimatedHours: 0,
        daysRemaining: null,
      });
    });

    it('o percentual arredonda (1 de 3 = 33%, 2 de 3 = 67%)', () => {
      const tres = [
        tarefa({ id: 'a', status: 'concluida' }),
        tarefa({ id: 'b' }),
        tarefa({ id: 'c' }),
      ];
      expect(summarizeProject(projeto(), tres, [], agora).pct).toBe(33);
      tres[1].status = 'concluida';
      expect(summarizeProject(projeto(), tres, [], agora).pct).toBe(67);
    });
  });

  it('o andamento das horas passa de 100 só na conta, nunca na barra', () => {
    expect(hoursProgress(5, 10)).toBe(50);
    expect(hoursProgress(10, 10)).toBe(100);
    expect(hoursProgress(25, 10)).toBe(100);
  });
});

describe('arquivos', () => {
  it('reconhece imagem pela terminação, sem diferenciar maiúsculas', () => {
    expect(isImageFile('foto.JPG')).toBe(true);
    expect(isImageFile('foto.jpeg')).toBe(true);
    expect(isImageFile('desenho.webp')).toBe(true);
    expect(isImageFile('esquema.svg')).toBe(false);
    expect(isImageFile('relatorio.pdf')).toBe(false);
    expect(isImageFile('foto.png.zip')).toBe(false);
  });

  it('a extensão é o que vem depois do último ponto (sem ponto, o nome inteiro)', () => {
    expect(fileExtension('relatorio.final.pdf')).toBe('pdf');
    expect(fileExtension('LEIAME')).toBe('LEIAME');
  });

  it('o caminho no bucket junta o projeto, a hora e o nome', () => {
    expect(uploadPath('p1', 1765000000000, 'foto.png')).toBe('p1/1765000000000-foto.png');
  });
});

describe('tempo real', () => {
  function comentario(id: string): ComentarioProjeto {
    return {
      id,
      project_id: 'p1',
      user_id: 'u-me',
      user_name: 'Lucas',
      content: 'oi',
      created_at: '2026-12-10T10:00:00Z',
    };
  }
  const mudanca = (
    m: Partial<MudancaTarefa> & Pick<MudancaTarefa, 'eventType'>,
  ): MudancaTarefa => ({
    new: tarefa(),
    old: {},
    ...m,
  });

  it('comentário novo entra no fim; o que a tela já tem é ignorado', () => {
    const lista = [comentario('c1')];
    expect(mergeComment(lista, comentario('c2')).map(c => c.id)).toEqual(['c1', 'c2']);
    expect(mergeComment(lista, comentario('c1'))).toBe(lista);
  });

  describe('applyTaskChange', () => {
    const lista = [tarefa({ id: 't1' }), tarefa({ id: 't2', title: 'Segunda' })];

    it('INSERT acrescenta no fim e ignora uma tarefa que já está', () => {
      const nova = tarefa({ id: 't3' });
      expect(
        applyTaskChange(lista, mudanca({ eventType: 'INSERT', new: nova })).map(t => t.id),
      ).toEqual(['t1', 't2', 't3']);
      expect(applyTaskChange(lista, mudanca({ eventType: 'INSERT', new: lista[0] }))).toBe(lista);
    });

    it('UPDATE troca a tarefa de mesmo id e mantém a ordem', () => {
      const depois = applyTaskChange(
        lista,
        mudanca({ eventType: 'UPDATE', new: tarefa({ id: 't2', status: 'concluida' }) }),
      );
      expect(depois.map(t => t.id)).toEqual(['t1', 't2']);
      expect(depois[1].status).toBe('concluida');
    });

    it('DELETE tira a tarefa pelo id antigo', () => {
      const depois = applyTaskChange(
        lista,
        mudanca({ eventType: 'DELETE', new: {} as TarefaProjeto, old: { id: 't1' } }),
      );
      expect(depois.map(t => t.id)).toEqual(['t2']);
    });
  });

  describe('shouldNotifyAssignment', () => {
    it('avisa quando uma tarefa da própria pessoa é atualizada', () => {
      const change = mudanca({ eventType: 'UPDATE', new: tarefa({ assigned_to: 'u-me' }) });
      expect(shouldNotifyAssignment(change, 'u-me')).toBe(true);
    });

    it('não avisa em INSERT nem DELETE, nem de tarefa de outra pessoa ou sem responsável', () => {
      const dela = tarefa({ assigned_to: 'u-me' });
      expect(shouldNotifyAssignment(mudanca({ eventType: 'INSERT', new: dela }), 'u-me')).toBe(
        false,
      );
      expect(shouldNotifyAssignment(mudanca({ eventType: 'DELETE', new: dela }), 'u-me')).toBe(
        false,
      );
      expect(
        shouldNotifyAssignment(
          mudanca({ eventType: 'UPDATE', new: tarefa({ assigned_to: 'u-ana' }) }),
          'u-me',
        ),
      ).toBe(false);
      expect(shouldNotifyAssignment(mudanca({ eventType: 'UPDATE', new: tarefa() }), 'u-me')).toBe(
        false,
      );
      expect(shouldNotifyAssignment(mudanca({ eventType: 'UPDATE', new: dela }), undefined)).toBe(
        false,
      );
    });
  });
});
