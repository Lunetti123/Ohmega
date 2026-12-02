import { useNavigate } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';
import type { LogAuditoria } from '../types';
import { ACTION_ICONS, timeAgo } from '../view';

/** As últimas ações do sistema (o feed é atualizado ao vivo). */
export default function FeedAtividade({ logs }: { logs: LogAuditoria[] }) {
  const navigate = useNavigate();
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 shadow-xl overflow-hidden flex flex-col">
      <div className="flex items-center gap-2 mb-4 flex-shrink-0">
        <TrendingUp className="w-4 h-4 text-purple-400" />
        <h4 className="font-bold text-sm uppercase tracking-wider text-gray-400">
          Atividade Recente
        </h4>
      </div>
      <div className="space-y-3 overflow-y-auto flex-1">
        {logs.length === 0 && (
          <p className="text-gray-600 text-sm text-center py-8">
            Nenhuma atividade registrada ainda.
          </p>
        )}
        {logs.map(log => (
          <div key={log.id} className="flex items-start gap-3 group">
            <div className="w-8 h-8 rounded-full bg-[#121212] border border-gray-800 flex items-center justify-center text-sm flex-shrink-0 group-hover:border-gray-700 transition">
              {ACTION_ICONS[log.action ?? ''] ?? '📝'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-white leading-snug">
                <span className="font-bold text-gray-300">{log.user_name}</span>{' '}
                <span className="text-gray-500">{log.action?.toLowerCase()}</span>
              </p>
              {log.details && (
                <p className="text-[10px] text-gray-600 mt-0.5 truncate">{log.details}</p>
              )}
            </div>
            <span className="text-[10px] text-gray-700 flex-shrink-0 whitespace-nowrap mt-0.5">
              {timeAgo(log.created_at)}
            </span>
          </div>
        ))}
      </div>
      <button
        onClick={() => navigate('/auditoria')}
        className="mt-4 text-xs text-gray-500 hover:text-ohmega-green transition text-center pt-3 border-t border-gray-800 flex-shrink-0"
      >
        Ver auditoria completa →
      </button>
    </div>
  );
}
