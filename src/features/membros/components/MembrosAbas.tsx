import type { ReactNode } from 'react';
import { Users, Layers } from 'lucide-react';
import type { AbaMembros } from '../types';

interface MembrosAbasProps {
  tab: AbaMembros;
  onChange: (tab: AbaMembros) => void;
}

const ABAS: { key: AbaMembros; label: string; icon: ReactNode }[] = [
  { key: 'membros', label: 'Membros', icon: <Users className="w-4 h-4" /> },
  { key: 'equipes', label: 'Equipes', icon: <Layers className="w-4 h-4" /> },
];

export default function MembrosAbas({ tab, onChange }: MembrosAbasProps) {
  return (
    <div className="flex gap-1 mb-6 bg-[#161616] border border-gray-800 rounded-2xl p-1 w-fit animate-fade-in-up">
      {ABAS.map(t => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${tab === t.key ? 'bg-ohmega-green/15 text-ohmega-green border border-ohmega-green/30' : 'text-gray-400 hover:text-white'}`}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  );
}
