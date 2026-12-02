import { Pin, Trash2, Clock, Circle, CheckCircle2 } from 'lucide-react';
import type { Comunicado } from '../types';
import { getTypeCfg, timeAgo } from '../view';

interface ComunicadoCardProps {
  item: Comunicado;
  /** Posição na lista, para o atraso da animação de entrada. */
  index: number;
  isUnread: boolean;
  canManage: boolean;
  canDelete: boolean;
  onMarkRead: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
}

export default function ComunicadoCard({
  item,
  index: idx,
  isUnread,
  canManage,
  canDelete: canDel,
  onMarkRead,
  onTogglePin,
  onDelete,
}: ComunicadoCardProps) {
  const cfg = getTypeCfg(item.type);
  const Icon = cfg.icon;

  return (
    <div
      className={`${cfg.bg} border ${cfg.border} rounded-2xl p-5 shadow-xl relative animate-fade-in-up transition-all ${item.is_pinned ? 'ring-1 ring-ohmega-green/20' : ''} ${isUnread ? 'ring-1 ring-white/10' : 'opacity-90'}`}
      style={{ animationDelay: `${idx * 0.05}s` }}
    >
      {/* Badge novo */}
      {isUnread && (
        <div
          className="absolute top-3 left-3 w-2 h-2 bg-ohmega-green rounded-full animate-pulse"
          title="Novo"
        />
      )}

      {item.is_pinned && (
        <div className="absolute top-3 right-12 flex items-center gap-1 text-ohmega-green text-[10px] font-bold bg-ohmega-green/10 px-2 py-0.5 rounded-full border border-ohmega-green/20">
          <Pin className="w-3 h-3" />
          Fixado
        </div>
      )}

      <div className="flex items-start gap-4">
        <div className={`p-2.5 rounded-xl ${cfg.bg} border ${cfg.border} flex-shrink-0`}>
          <Icon className={`w-5 h-5 ${cfg.text}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-3 flex-wrap mb-1">
            <h3 className="text-lg font-extrabold text-white leading-tight">{item.title}</h3>
            <span
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${cfg.bg} border ${cfg.border} ${cfg.text} uppercase tracking-wider flex-shrink-0`}
            >
              {cfg.label}
            </span>
            {isUnread && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400 flex-shrink-0">
                Novo
              </span>
            )}
          </div>
          {item.body && (
            <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line mt-2">
              {item.body}
            </p>
          )}
          <div className="flex items-center gap-3 mt-3 text-xs text-gray-500 flex-wrap">
            <span className="font-semibold text-gray-400">{item.created_by_name}</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {timeAgo(item.created_at)}
            </span>
          </div>
        </div>

        <div className="flex gap-2 flex-shrink-0 flex-col items-center">
          {/* Marcar como lido/não lido */}
          <button
            onClick={onMarkRead}
            title={isUnread ? 'Marcar como lido' : 'Já lido'}
            className={`p-2 rounded-xl border transition-all active:scale-90 ${isUnread ? 'text-ohmega-green border-ohmega-green/30 bg-ohmega-green/10 hover:bg-ohmega-green/20' : 'text-gray-700 border-gray-800 opacity-50'}`}
          >
            {isUnread ? <Circle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          </button>
          {canManage && (
            <button
              onClick={onTogglePin}
              title={item.is_pinned ? 'Desafixar' : 'Fixar no topo'}
              className={`p-2 rounded-xl border transition-all active:scale-90 ${item.is_pinned ? 'text-ohmega-green border-ohmega-green/30 bg-ohmega-green/10' : 'text-gray-500 border-gray-700 hover:text-ohmega-green hover:border-ohmega-green/30 hover:bg-ohmega-green/5'}`}
            >
              <Pin className="w-4 h-4" />
            </button>
          )}
          {canDel && (
            <button
              onClick={onDelete}
              className="p-2 rounded-xl border border-gray-700 text-gray-500 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/5 transition-all active:scale-90"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
