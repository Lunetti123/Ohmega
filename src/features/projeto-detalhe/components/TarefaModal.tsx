import type { Dispatch, SetStateAction } from 'react';
import { Plus, Users, X } from 'lucide-react';
import type { CargoEquipe, FormularioTarefa, MembroProjeto, UsuarioProjeto } from '../types';
import {
  PRIORITIES,
  TASK_TYPES,
  assignCargo,
  assignWholeTeam,
  removeChecklistItem,
  toggleAssignedUser,
  toggleChecklistItem,
} from '../view';

interface Props {
  open: boolean;
  /** Editando uma tarefa que já existe (senão, criando). */
  editing: boolean;
  form: FormularioTarefa;
  setForm: Dispatch<SetStateAction<FormularioTarefa>>;
  newChecklistItem: string;
  setNewChecklistItem: (text: string) => void;
  saving: boolean;
  members: MembroProjeto[];
  allUsers: UsuarioProjeto[];
  teamRoles: CargoEquipe[];
  onClose: () => void;
  onSave: () => void;
  onAddChecklistItem: () => void;
}

/** O modal de criar ou editar tarefa: tipo, título, prioridade, responsáveis, horas, prazo e checklist. */
export default function TarefaModal({
  open,
  editing,
  form: taskForm,
  setForm: setTaskForm,
  newChecklistItem,
  setNewChecklistItem,
  saving,
  members,
  allUsers,
  teamRoles,
  onClose,
  onSave,
  onAddChecklistItem,
}: Props) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-800 flex justify-between items-center">
          <h2 className="text-xl font-bold">{editing ? '✏️ Editar Tarefa' : '📋 Nova Tarefa'}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition active:scale-90"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Tipo de tarefa */}
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-2 block">Tipo</label>
            <div className="flex gap-2 flex-wrap">
              {TASK_TYPES.map(t => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTaskForm({ ...taskForm, task_type: t.key })}
                  className={`py-1.5 px-3 rounded-xl text-xs font-bold border transition-all active:scale-95 ${taskForm.task_type === t.key ? `${t.color} border-current bg-white/5` : 'text-gray-600 border-gray-800 hover:border-gray-600'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={taskForm.title}
            onChange={e => setTaskForm({ ...taskForm, title: e.target.value })}
            placeholder="Título da tarefa *"
            autoFocus
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition text-white"
          />
          <textarea
            value={taskForm.description}
            onChange={e => setTaskForm({ ...taskForm, description: e.target.value })}
            placeholder="Descrição (opcional)"
            rows={2}
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none text-white"
          />

          <div>
            <label className="text-xs font-semibold text-gray-400 mb-2 block">Prioridade</label>
            <div className="flex gap-2">
              {PRIORITIES.map(p => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setTaskForm({ ...taskForm, priority: p.key })}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 ${taskForm.priority === p.key ? `${p.c} border-current bg-white/5` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Responsável — por pessoa OU por cargo */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-400 block">Atribuir Equipe</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {members.map(m => {
                const u = allUsers.find(x => x.id === m.user_id);
                if (!u) return null;
                const isSelected = taskForm.assigned_users?.some(au => au.id === u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setTaskForm(toggleAssignedUser(taskForm, u))}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${isSelected ? 'bg-ohmega-green/20 border-ohmega-green text-ohmega-green' : 'border-gray-800 text-gray-400 hover:border-gray-500'}`}
                  >
                    {u.name.split(' ')[0]}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setTaskForm(assignWholeTeam(taskForm, members, allUsers))}
                className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all border border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
              >
                Equipe Toda
              </button>
            </div>

            {/* OU por cargo */}
            {teamRoles.length > 0 && (
              <div>
                <p className="text-[10px] text-gray-600 text-center mb-1.5">
                  — ou atribuir a um cargo (notifica todos) —
                </p>
                <select
                  value={taskForm.assigned_cargo}
                  onChange={e => setTaskForm(assignCargo(taskForm, e.target.value))}
                  className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-sm text-white focus:border-purple-500 outline-none"
                >
                  <option value="">— Nenhum cargo —</option>
                  {teamRoles.map(r => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                      {r.description ? ` · ${r.description}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {taskForm.assigned_cargo && (
              <p className="text-[10px] text-purple-400 flex items-center gap-1">
                <Users className="w-3 h-3" />
                Todos com cargo "{taskForm.assigned_cargo}" serão notificados ao criar a tarefa
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">
                Horas estimadas
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={taskForm.estimated_hours}
                onChange={e => setTaskForm({ ...taskForm, estimated_hours: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 focus:border-ohmega-green outline-none transition text-white text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Prazo</label>
              <input
                type="date"
                value={taskForm.due_date}
                onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 focus:border-ohmega-green outline-none transition text-white text-sm"
              />
            </div>
          </div>

          {/* Checklist */}
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-2 block">
              Checklist
              {taskForm.checklist.length > 0 && (
                <span className="ml-2 text-ohmega-green">
                  {taskForm.checklist.filter(c => c.done).length}/{taskForm.checklist.length}
                </span>
              )}
            </label>
            <div className="space-y-2 mb-2">
              {taskForm.checklist.map(item => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 bg-[#121212] rounded-xl px-3 py-2 border border-gray-800"
                >
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() =>
                      setTaskForm(prev => ({
                        ...prev,
                        checklist: toggleChecklistItem(prev.checklist, item.id),
                      }))
                    }
                    className="w-4 h-4 accent-ohmega-green flex-shrink-0"
                  />
                  <span
                    className={`text-sm flex-1 ${item.done ? 'line-through text-gray-600' : 'text-gray-300'}`}
                  >
                    {item.text}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setTaskForm(prev => ({
                        ...prev,
                        checklist: removeChecklistItem(prev.checklist, item.id),
                      }))
                    }
                    className="text-gray-700 hover:text-red-400 transition flex-shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newChecklistItem}
                onChange={e => setNewChecklistItem(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    onAddChecklistItem();
                  }
                }}
                placeholder="Adicionar item ao checklist..."
                className="flex-1 bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition"
              />
              <button
                type="button"
                onClick={onAddChecklistItem}
                className="px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition active:scale-90"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <button
            onClick={onSave}
            disabled={saving || !taskForm.title}
            className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            {saving ? 'Salvando...' : editing ? 'Salvar Alterações' : 'Criar Tarefa 📋'}
          </button>
        </div>
      </div>
    </div>
  );
}
