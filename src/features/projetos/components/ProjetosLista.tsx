import type {
  ContagemMembrosPorProjeto,
  ContagemTarefasPorProjeto,
  ModoLista,
  ProjetoItem,
} from '../types';
import ProjetoCardGrid from './ProjetoCardGrid';
import ProjetoCardLista from './ProjetoCardLista';

interface ProjetosListaProps {
  /** Projetos já filtrados e ordenados. */
  projects: ProjetoItem[];
  viewMode: ModoLista;
  canManage: boolean;
  taskCounts: ContagemTarefasPorProjeto;
  memberCounts: ContagemMembrosPorProjeto;
  onOpen: (id: string) => void;
  onEdit: (proj: ProjetoItem) => void;
  onClone: (proj: ProjetoItem) => void;
  onDelete: (id: string) => void;
}

/** O aviso de lista vazia e os projetos, em cartões ou em linhas. */
export default function ProjetosLista({
  projects,
  viewMode,
  canManage,
  taskCounts,
  memberCounts,
  onOpen,
  onEdit,
  onClone,
  onDelete,
}: ProjetosListaProps) {
  return (
    <>
      {/* Empty state */}
      {projects.length === 0 && (
        <div className="text-center py-24 animate-fade-in-up">
          <div className="text-6xl mb-4">🚀</div>
          <p className="text-gray-400 text-lg font-bold">Nenhum registro encontrado</p>
          <p className="text-gray-600 text-sm mt-2">
            {canManage ? (
              <>
                Clique em <span className="text-ohmega-green font-bold">+ Novo Registro</span> para
                criar!
              </>
            ) : (
              'Nenhum projeto cadastrado ainda.'
            )}
          </p>
        </div>
      )}

      {/* Grid / Lista */}
      <div
        className={
          viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5' : 'space-y-3'
        }
      >
        {projects.map((proj, idx) => {
          const Card = viewMode === 'list' ? ProjetoCardLista : ProjetoCardGrid;
          return (
            <Card
              key={proj.id}
              proj={proj}
              index={idx}
              taskCount={taskCounts[proj.id]}
              memberCount={memberCounts[proj.id] ?? 0}
              canManage={canManage}
              onOpen={() => onOpen(proj.id)}
              onEdit={() => onEdit(proj)}
              onClone={() => onClone(proj)}
              onDelete={() => onDelete(proj.id)}
            />
          );
        })}
      </div>
    </>
  );
}
