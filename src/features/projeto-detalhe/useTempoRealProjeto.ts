import { useEffect, type Dispatch, type SetStateAction } from 'react';
import type { ToastType } from '../../components/Toast';
import { subscribeToComments, subscribeToTasks } from './api';
import type { ComentarioProjeto, TarefaProjeto } from './types';
import { applyTaskChange, mergeComment, shouldNotifyAssignment } from './view';

interface Params {
  id: string;
  profileId: string | undefined;
  addToast: (message: string, type?: ToastType) => void;
  setComments: Dispatch<SetStateAction<ComentarioProjeto[]>>;
  setTasks: Dispatch<SetStateAction<TarefaProjeto[]>>;
}

/**
 * Acompanha o projeto ao vivo: comentário novo entra na lista e qualquer mudança de tarefa atualiza
 * o quadro. Quando uma tarefa atualizada está com a pessoa logada, aparece o aviso. As assinaturas
 * são canceladas ao sair da página ou trocar de projeto.
 */
export function useTempoRealProjeto({ id, profileId, addToast, setComments, setTasks }: Params) {
  useEffect(() => {
    if (!id) return;

    const cancelComments = subscribeToComments(id, comment =>
      setComments(prev => mergeComment(prev, comment)),
    );

    const cancelTasks = subscribeToTasks(id, change => {
      // Notifica se foi atribuído ao usuário logado
      if (shouldNotifyAssignment(change, profileId)) {
        addToast(`⚡ Você foi atribuído à tarefa: "${change.new.title}"`);
      }
      // Atualiza a lista de tarefas
      setTasks(prev => applyTaskChange(prev, change));
    });

    return () => {
      cancelComments();
      cancelTasks();
    };
  }, [id, profileId, addToast, setComments, setTasks]);
}
