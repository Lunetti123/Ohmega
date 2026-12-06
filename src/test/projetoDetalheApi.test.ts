import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client, isSupabaseConfigured: true };
});

import {
  createComment,
  createFileRecord,
  createMember,
  createTask,
  deleteFileRecord,
  deleteMember,
  deleteTask,
  fetchCargosEquipe,
  fetchDadosProjeto,
  fetchUsuarioParaAviso,
  subscribeToComments,
  subscribeToTasks,
  updateProject,
  updateProjectStatus,
  updateTask,
  updateTaskChecklist,
  updateTaskStatus,
  uploadProjectFile,
} from '../features/projeto-detalhe/api';
import { EMPTY_TASK_FORM, buildTaskFields } from '../features/projeto-detalhe/view';
import { fakeSupabase } from './fakeSupabase';

beforeEach(() => {
  fakeSupabase.reset();
});

describe('fetchDadosProjeto', () => {
  it('pede as sete tabelas do projeto, com colunas listadas', async () => {
    fakeSupabase.setTable('projects', { data: { id: 'p1', title: 'Carro' } });
    fakeSupabase.setTable('project_tasks', { data: [{ id: 't1' }] });
    fakeSupabase.setTable('project_members', { data: [{ id: 'm1' }] });
    fakeSupabase.setTable('project_comments', { data: [{ id: 'c1' }] });
    fakeSupabase.setTable('project_files', { data: [{ id: 'f1' }] });
    fakeSupabase.setTable('users', { data: [{ id: 'u1' }] });
    fakeSupabase.setTable('project_activities', { data: [{ id: 'a1' }] });

    const dados = await fetchDadosProjeto('p1');

    expect(dados.project).toEqual({ id: 'p1', title: 'Carro' });
    expect(dados.tasks).toEqual([{ id: 't1' }]);
    expect(dados.members).toEqual([{ id: 'm1' }]);
    expect(dados.comments).toEqual([{ id: 'c1' }]);
    expect(dados.files).toEqual([{ id: 'f1' }]);
    expect(dados.users).toEqual([{ id: 'u1' }]);
    expect(dados.activities).toEqual([{ id: 'a1' }]);

    const selects = fakeSupabase.calls.filter(call => call.op === 'select');
    expect(selects.map(call => call.table)).toEqual([
      'projects',
      'project_tasks',
      'project_members',
      'project_comments',
      'project_files',
      'users',
      'project_activities',
    ]);
    expect(selects.every(call => call.columns && !call.columns.includes('*'))).toBe(true);
  });

  it('filtra pelo projeto e mantém a ordem de cada lista', async () => {
    fakeSupabase.setTable('projects', { data: { id: 'p1' } });

    await fetchDadosProjeto('p1');

    const filtros = (tabela: string) => fakeSupabase.callsTo(tabela, 'select')[0].filters;
    expect(filtros('projects')).toEqual([['eq', 'id', 'p1']]);
    expect(filtros('project_tasks')).toEqual([
      ['eq', 'project_id', 'p1'],
      ['order', 'created_at', { ascending: true }],
    ]);
    expect(filtros('project_members')).toEqual([['eq', 'project_id', 'p1']]);
    expect(filtros('project_comments')).toEqual([
      ['eq', 'project_id', 'p1'],
      ['order', 'created_at', { ascending: true }],
    ]);
    expect(filtros('project_files')).toEqual([
      ['eq', 'project_id', 'p1'],
      ['order', 'created_at', { ascending: false }],
    ]);
    expect(filtros('users')).toEqual([['neq', 'role', 'public']]);
    expect(filtros('project_activities')).toEqual([['eq', 'project_id', 'p1']]);
  });

  it('sem o projeto, devolve nulo nele (a tela volta para a lista)', async () => {
    fakeSupabase.setTable('projects', { data: null, error: { message: 'não achei' } });

    const dados = await fetchDadosProjeto('p-que-nao-existe');

    expect(dados.project).toBeNull();
  });

  it('uma consulta que falha deixa só a lista dela vazia', async () => {
    fakeSupabase.setTable('projects', { data: { id: 'p1' } });
    fakeSupabase.setTable('project_tasks', { data: null, error: { message: 'falhou' } });
    fakeSupabase.setTable('project_members', { data: [{ id: 'm1' }] });

    const dados = await fetchDadosProjeto('p1');

    expect(dados.tasks).toBeNull();
    expect(dados.members).toEqual([{ id: 'm1' }]);
  });
});

describe('fetchCargosEquipe', () => {
  it('pede id, nome e descrição dos cargos, por nome', async () => {
    fakeSupabase.setTable('team_roles', { data: [{ id: 'r1', name: 'Mecânica' }] });

    const cargos = await fetchCargosEquipe();

    expect(cargos).toEqual([{ id: 'r1', name: 'Mecânica' }]);
    const busca = fakeSupabase.callsTo('team_roles', 'select')[0];
    expect(busca.columns).toBe('id, name, description');
    expect(busca.filters).toEqual([['order', 'name']]);
  });

  it('se a consulta falha, devolve nulo', async () => {
    fakeSupabase.setTable('team_roles', { data: null, error: { message: 'falhou' } });

    expect(await fetchCargosEquipe()).toBeNull();
  });
});

describe('tarefas', () => {
  it('cria com o projeto e o status "pendente"', async () => {
    const fields = buildTaskFields({ ...EMPTY_TASK_FORM, title: 'Soldar' }, []);

    await createTask({ ...fields, project_id: 'p1', status: 'pendente' });

    const call = fakeSupabase.callsTo('project_tasks', 'insert')[0];
    expect(call.payload).toMatchObject({ title: 'Soldar', project_id: 'p1', status: 'pendente' });
  });

  it('edita, muda o status, grava o checklist e apaga pelo id', async () => {
    await updateTask('t1', buildTaskFields({ ...EMPTY_TASK_FORM, title: 'Novo' }, []));
    await updateTaskStatus('t1', 'revisao');
    await updateTaskChecklist('t1', [{ id: 'a', text: 'Cortar', done: true }]);
    await deleteTask('t1');

    const updates = fakeSupabase.callsTo('project_tasks', 'update');
    expect(updates.map(call => call.filters)).toEqual([
      [['eq', 'id', 't1']],
      [['eq', 'id', 't1']],
      [['eq', 'id', 't1']],
    ]);
    expect(updates[0].payload).toMatchObject({ title: 'Novo' });
    expect(updates[1].payload).toEqual({ status: 'revisao' });
    expect(updates[2].payload).toEqual({ checklist: [{ id: 'a', text: 'Cortar', done: true }] });
    expect(fakeSupabase.callsTo('project_tasks', 'delete')[0].filters).toEqual([
      ['eq', 'id', 't1'],
    ]);
  });

  it('o aviso por e-mail busca só e-mail, nome e a preferência de quem recebeu', async () => {
    fakeSupabase.setTable('users', {
      data: { email: 'ana@ohmega.dev', name: 'Ana', notif_email: true },
    });

    const { data } = await fetchUsuarioParaAviso('u-ana');

    expect(data).toEqual({ email: 'ana@ohmega.dev', name: 'Ana', notif_email: true });
    const call = fakeSupabase.callsTo('users', 'select')[0];
    expect(call.columns).toBe('email, name, notif_email');
    expect(call.filters).toEqual([['eq', 'id', 'u-ana']]);
  });
});

describe('membros, comentários e arquivos', () => {
  it('adiciona e remove membro', async () => {
    await createMember({ project_id: 'p1', user_id: 'u-ana', role: 'membro' });
    await deleteMember('m1');

    expect(fakeSupabase.callsTo('project_members', 'insert')[0].payload).toEqual({
      project_id: 'p1',
      user_id: 'u-ana',
      role: 'membro',
    });
    expect(fakeSupabase.callsTo('project_members', 'delete')[0].filters).toEqual([
      ['eq', 'id', 'm1'],
    ]);
  });

  it('grava o comentário', async () => {
    await createComment({ project_id: 'p1', user_id: 'u-me', user_name: 'Lucas', content: 'oi' });

    expect(fakeSupabase.callsTo('project_comments', 'insert')[0].payload).toEqual({
      project_id: 'p1',
      user_id: 'u-me',
      user_name: 'Lucas',
      content: 'oi',
    });
  });

  it('envia o arquivo para o bucket "project-files" e devolve o endereço público', async () => {
    const file = new File(['x'], 'foto.png', { type: 'image/png' });

    const resultado = await uploadProjectFile('p1/123-foto.png', file);

    expect(fakeSupabase.uploads).toHaveLength(1);
    expect(fakeSupabase.uploads[0]).toMatchObject({
      bucket: 'project-files',
      path: 'p1/123-foto.png',
    });
    expect(resultado.error).toBeNull();
    expect(resultado.url).toContain('p1/123-foto.png');
  });

  it('o erro do envio volta sem endereço', async () => {
    fakeSupabase.failUploadsWith({ message: 'bucket cheio' });

    const resultado = await uploadProjectFile('p1/1-a.txt', new File(['x'], 'a.txt'));

    expect(resultado).toEqual({ url: null, error: { message: 'bucket cheio' } });
  });

  it('grava e apaga o registro do arquivo', async () => {
    await createFileRecord({
      project_id: 'p1',
      name: 'foto.png',
      file_url: 'https://x/foto.png',
      file_type: 'png',
      uploaded_by: 'u-me',
      uploaded_by_name: 'Lucas',
    });
    await deleteFileRecord('f1');

    expect(fakeSupabase.callsTo('project_files', 'insert')[0].payload).toMatchObject({
      name: 'foto.png',
      file_type: 'png',
    });
    expect(fakeSupabase.callsTo('project_files', 'delete')[0].filters).toEqual([
      ['eq', 'id', 'f1'],
    ]);
  });
});

describe('projeto', () => {
  it('salva a edição e troca só o status', async () => {
    await updateProject('p1', {
      title: 'Novo',
      description: null,
      status: 'ativo',
      priority: 'alta',
      start_date: null,
      end_date: null,
      estimated_hours: null,
      reviewer_id: null,
      reviewer_name: null,
      cover_color: '#3B82F6',
    });
    await updateProjectStatus('p1', 'pausado');

    const updates = fakeSupabase.callsTo('projects', 'update');
    expect(updates[0].payload).toMatchObject({ title: 'Novo', cover_color: '#3B82F6' });
    expect(updates[1].payload).toEqual({ status: 'pausado' });
    expect(updates.every(call => call.filters[0].join() === 'eq,id,p1')).toBe(true);
  });
});

describe('tempo real', () => {
  it('os comentários: assina o projeto certo, entrega a linha nova e cancela', () => {
    const recebidos: unknown[] = [];

    const cancelar = subscribeToComments('p1', c => recebidos.push(c));

    expect(fakeSupabase.activeSubscriptions).toBe(1);
    fakeSupabase.emitRealtime('INSERT', 'project_comments', { new: { id: 'c1' } });
    expect(recebidos).toEqual([{ id: 'c1' }]);

    cancelar();
    expect(fakeSupabase.activeSubscriptions).toBe(0);
  });

  it('as tarefas: entrega o tipo da mudança, a linha nova e a antiga', () => {
    const recebidas: unknown[] = [];

    const cancelar = subscribeToTasks('p1', c => recebidas.push(c));

    fakeSupabase.emitRealtime('UPDATE', 'project_tasks', {
      new: { id: 't1', status: 'concluida' },
      old: { id: 't1' },
    });
    fakeSupabase.emitRealtime('DELETE', 'project_tasks', { new: {}, old: { id: 't2' } });

    expect(recebidas).toEqual([
      { eventType: 'UPDATE', new: { id: 't1', status: 'concluida' }, old: { id: 't1' } },
      { eventType: 'DELETE', new: {}, old: { id: 't2' } },
    ]);
    cancelar();
    expect(fakeSupabase.activeSubscriptions).toBe(0);
  });
});
