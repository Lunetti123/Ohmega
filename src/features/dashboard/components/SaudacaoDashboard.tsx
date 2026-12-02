import { useNavigate } from 'react-router-dom';
import { Plus, TrendingUp } from 'lucide-react';
import type { ComparacaoSemanal } from '../types';

interface SaudacaoDashboardProps {
  /** Nome de quem está logado; sem nome a saudação diz "parceiro". */
  name: string | null | undefined;
  weeklyComparison: ComparacaoSemanal | null;
}

/** "Painel de Controle", o botão de criar evento e o comparativo de atividade da semana. */
export default function SaudacaoDashboard({ name, weeklyComparison }: SaudacaoDashboardProps) {
  const navigate = useNavigate();
  return (
    <>
      {/* Heading */}
      <div className="flex justify-between items-start md:items-end animate-fade-in-up gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Painel de Controle
          </h1>
          <p className="text-gray-400 mt-1 text-sm md:text-base">
            Olá,{' '}
            <span className="text-ohmega-green font-bold">{name?.split(' ')[0] || 'parceiro'}</span>{' '}
            — confira o que está rolando. ⚡
          </p>
        </div>
        <button
          onClick={() => navigate('/agenda')}
          className="flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-ohmega-green text-ohmega-dark font-bold rounded-xl hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.35)] transition-all hover:scale-105 active:scale-95 text-sm flex-shrink-0"
        >
          <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Criar Evento</span>
        </button>
      </div>

      {/* Progresso semanal */}
      {weeklyComparison && (
        <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 flex items-center gap-5 animate-fade-in-up">
          <div className="p-3 rounded-xl bg-ohmega-green/10 border border-ohmega-green/20 flex-shrink-0">
            <TrendingUp className="w-5 h-5 text-ohmega-green" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">
              Sua atividade esta semana
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-white">
                {weeklyComparison.thisWeek}
              </span>
              <span className="text-sm text-gray-500">ações</span>
              {weeklyComparison.lastWeek > 0 && (
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${weeklyComparison.thisWeek >= weeklyComparison.lastWeek ? 'text-ohmega-green bg-ohmega-green/10' : 'text-red-400 bg-red-400/10'}`}
                >
                  {weeklyComparison.thisWeek >= weeklyComparison.lastWeek ? '↑' : '↓'}{' '}
                  {Math.abs(weeklyComparison.thisWeek - weeklyComparison.lastWeek)} vs semana
                  passada
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
