import type { ReactNode } from 'react';
import { BookOpen, CheckSquare, MessageSquare, Paperclip, Users } from 'lucide-react';
import type { AbaProjeto } from '../types';

const TABS: { key: AbaProjeto; label: string; icon: ReactNode }[] = [
  { key: 'kanban', label: 'Tarefas', icon: <CheckSquare className="w-4 h-4" /> },
  { key: 'membros', label: 'Membros', icon: <Users className="w-4 h-4" /> },
  { key: 'diario', label: 'Diário', icon: <BookOpen className="w-4 h-4" /> },
  { key: 'arquivos', label: 'Arquivos', icon: <Paperclip className="w-4 h-4" /> },
  { key: 'comentarios', label: 'Comentários', icon: <MessageSquare className="w-4 h-4" /> },
];

interface Props {
  tab: AbaProjeto;
  onChange: (tab: AbaProjeto) => void;
}

/** A barra com as cinco abas da tela. */
export default function AbasProjeto({ tab, onChange }: Props) {
  return (
    <div className="flex gap-1 mb-6 bg-[#161616] border border-gray-800 rounded-2xl p-1 overflow-x-auto animate-fade-in-up">
      {TABS.map(t => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap flex-shrink-0 ${tab === t.key ? 'bg-ohmega-green/15 text-ohmega-green border border-ohmega-green/30' : 'text-gray-400 hover:text-white'}`}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  );
}
