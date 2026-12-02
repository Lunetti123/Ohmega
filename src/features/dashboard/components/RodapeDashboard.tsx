import { useNavigate } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { changelog } from '../../../data/changelog';
import { getMotivationalMessage } from '../../../lib/funMessages';
import { parseDbDate } from '../../../lib/dates';
import type { LogHoje } from '../types';

/** "Atividade de hoje": as 8 ações mais recentes do dia, de todo mundo. */
export function AtividadeDeHoje({ logs: allTodayLogs }: { logs: LogHoje[] }) {
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6 animate-fade-in-up">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-bold text-white">Atividade de hoje</h4>
        <span className="text-xs text-gray-500">
          {allTodayLogs.length} {allTodayLogs.length === 1 ? 'ação' : 'ações'}
        </span>
      </div>
      {allTodayLogs.length === 0 ? (
        <p className="text-gray-500 text-sm text-center py-4">
          Nenhuma atividade registrada hoje ainda.
        </p>
      ) : (
        <ul className="divide-y divide-gray-800">
          {allTodayLogs.slice(0, 8).map((log, i) => (
            <li key={i} className="py-2 text-sm text-gray-300">
              <span className="font-semibold text-white">{log.user_name}</span> {log.action}
              {log.details ? <span className="text-gray-500"> — {log.details}</span> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A versão mais nova do changelog, com a frase do dia. Não aparece se o changelog estiver vazio. */
export function UltimaAtualizacao() {
  const navigate = useNavigate();
  const latest = changelog[0];
  if (!latest) return null;
  const fmtDate = parseDbDate(latest.date).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6 animate-fade-in-up">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-ohmega-green" />
          <h4 className="font-bold text-white">Última Atualização</h4>
        </div>
        <span className="text-[10px] font-bold text-ohmega-green bg-ohmega-green/10 border border-ohmega-green/20 px-2.5 py-1 rounded-full">
          v{latest.version}
        </span>
      </div>
      <div className="bg-[#121212] border border-gray-800 rounded-xl p-4">
        <p className="text-sm font-bold text-white">{latest.title}</p>
        <p className="text-xs text-gray-500 mt-1">{latest.description}</p>
        <p className="text-[10px] text-gray-600 mt-2">Firmware atualizado em {fmtDate} ⚡</p>
      </div>
      <p className="text-[11px] text-gray-600 mt-3 italic text-center">
        {getMotivationalMessage()}
      </p>
      <button
        onClick={() => navigate('/atualizacoes')}
        className="w-full mt-3 text-xs text-gray-500 hover:text-ohmega-green transition py-1.5 font-medium"
      >
        Ver todas as atualizações →
      </button>
    </div>
  );
}
