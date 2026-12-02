import { Shield, CalendarDays, Mail } from 'lucide-react';
import type { Equipe, Membro } from '../types';
import { parseDbDate } from '../../../lib/dates';
import { getRoleCfg, type CargoOption } from '../view';

interface MembroCardProps {
  member: Membro;
  isSelf: boolean;
  memberTeams: Equipe[];
  /** Mostra o seletor de cargo (só a gestão, e nunca na própria conta). */
  canEditRole: boolean;
  /** Cargos que quem está logado pode atribuir. */
  roleOptions: CargoOption[];
  changing: boolean;
  onRoleChange: (role: string) => void;
}

export default function MembroCard({
  member: m,
  isSelf,
  memberTeams,
  canEditRole,
  roleOptions,
  changing,
  onRoleChange,
}: MembroCardProps) {
  const roleCfg = getRoleCfg(m.role);
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 flex items-center gap-5 hover:border-gray-700 transition-all group">
      {/* Avatar */}
      <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center font-bold text-ohmega-dark overflow-hidden flex-shrink-0 shadow-[0_0_10px_rgba(0,255,163,0.15)] group-hover:shadow-[0_0_16px_rgba(0,255,163,0.25)] transition-shadow">
        {m.avatar_url ? (
          <img
            src={m.avatar_url}
            alt={m.name ?? undefined}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-lg">{m.name?.charAt(0).toUpperCase() ?? '?'}</span>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 flex-wrap">
          <p className="font-bold text-white truncate">
            {m.name ?? 'Sem nome'}
            {isSelf && <span className="text-ohmega-green text-xs ml-1">(você)</span>}
          </p>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${roleCfg.color}`}
          >
            <Shield className="w-2.5 h-2.5" />
            {roleCfg.label}
          </span>
        </div>
        <div className="flex gap-4 mt-1 flex-wrap">
          <p className="text-xs text-gray-500 flex items-center gap-1">
            <Mail className="w-3 h-3" />
            {m.email}
          </p>
          {m.joined_project_at && (
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <CalendarDays className="w-3 h-3" />
              desde{' '}
              {parseDbDate(m.joined_project_at).toLocaleDateString('pt-BR', {
                month: 'long',
                year: 'numeric',
              })}
            </p>
          )}
        </div>
        {/* Equipes do membro */}
        {memberTeams.length > 0 && (
          <div className="flex gap-1.5 mt-2 flex-wrap">
            {memberTeams.map(t => (
              <span
                key={t.id}
                className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                style={{ color: t.color, borderColor: t.color + '50', background: t.color + '15' }}
              >
                {t.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Alterar cargo */}
      {canEditRole && (
        <div className="flex flex-col gap-1 items-end flex-shrink-0">
          {m.role === 'public' && (
            <span className="text-[9px] text-yellow-500 font-bold uppercase tracking-wide">
              Aguardando aprovação
            </span>
          )}
          <div className="flex gap-2 items-center">
            <select
              value={m.role ?? undefined}
              disabled={changing}
              onChange={e => onRoleChange(e.target.value)}
              className={`bg-[#121212] border rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition disabled:opacity-50 cursor-pointer ${m.role === 'public' ? 'border-yellow-500/50 animate-pulse' : 'border-gray-700'}`}
            >
              {roleOptions.map(r => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
            {changing && (
              <div className="w-4 h-4 border-2 border-ohmega-green border-t-transparent animate-spin rounded-full" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
