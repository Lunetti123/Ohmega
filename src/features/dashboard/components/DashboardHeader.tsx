import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Bell, CheckCircle, Search } from 'lucide-react';
import SidebarToggle from '../../../components/SidebarToggle';
import { getEventStyle } from '../../agenda/eventos';
import type { EventoBase, EventoNaTela } from '../../agenda/types';
import { getRoleBadge } from '../../perfil/view';
import type { Profile } from '../../../types';
import { getDaysLate } from '../view';

interface DashboardHeaderProps {
  profile: Profile;
  overdueEvents: number;
  /** Os eventos atrasados, na ordem em que vieram (o painel ordena do mais recente). */
  overdueList: EventoNaTela<EventoBase>[];
  todayStr: string;
}

/** Barra do topo: busca, sino com o painel de atrasos e o atalho para o perfil. */
export default function DashboardHeader({
  profile,
  overdueEvents,
  overdueList,
  todayStr,
}: DashboardHeaderProps) {
  const navigate = useNavigate();
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const roleBadge = getRoleBadge(profile.role);

  return (
    <header className="h-16 md:h-20 bg-[#161616]/80 backdrop-blur-md border-b border-gray-800 flex items-center justify-between px-4 md:px-8 sticky top-0 z-10 flex-shrink-0">
      <div className="flex items-center gap-3">
        <SidebarToggle className="" />
        <div className="hidden sm:flex items-center bg-[#121212] border border-gray-700 rounded-lg px-4 py-2 w-48 md:w-80 focus-within:border-ohmega-green transition">
          <Search className="w-4 h-4 text-gray-500 flex-shrink-0" />
          <input
            type="text"
            placeholder="Pesquisar eventos..."
            className="bg-transparent border-none text-white px-3 w-full outline-none text-sm"
          />
        </div>
      </div>
      <div className="flex items-center gap-3 md:gap-5">
        <div className="relative">
          <button
            onClick={() => setShowNotifPanel(p => !p)}
            className="relative text-gray-400 hover:text-white transition active:scale-90"
          >
            <Bell className="w-6 h-6" />
            {overdueEvents > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[9px] flex items-center justify-center font-bold border-2 border-[#161616]">
                {overdueEvents > 9 ? '9+' : overdueEvents}
              </span>
            )}
          </button>
          {showNotifPanel && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowNotifPanel(false)} />
              <div className="absolute right-0 top-10 z-30 w-80 bg-[#1a1a1a] border border-gray-700 rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-[#161616]">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400" />
                    <span className="text-sm font-bold text-white">Notificações</span>
                  </div>
                  {overdueEvents > 0 && (
                    <span className="text-[10px] font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                      {overdueEvents} em atraso
                    </span>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {overdueEvents === 0 ? (
                    <div className="py-8 text-center">
                      <CheckCircle className="w-8 h-8 mx-auto mb-2 text-ohmega-green opacity-60" />
                      <p className="text-sm text-gray-500">Tudo em dia! Sem atrasos. ✅</p>
                    </div>
                  ) : (
                    <div className="p-2 space-y-1">
                      {[...overdueList]
                        .sort((a, b) => b.event_date.localeCompare(a.event_date))
                        .map(ev => {
                          const s = getEventStyle(ev);
                          const daysLate = getDaysLate(todayStr, ev.event_date);
                          return (
                            <button
                              key={ev.id}
                              onClick={() => {
                                setShowNotifPanel(false);
                                navigate('/agenda');
                              }}
                              style={{ borderLeftColor: s.color }}
                              className="w-full text-left p-3 rounded-xl bg-[#121212] border border-gray-800 border-l-4 hover:bg-[#222] transition group"
                            >
                              <p className="text-xs font-bold text-white truncate group-hover:text-ohmega-green transition">
                                {s.emoji} {ev.title}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[10px] text-gray-500 capitalize">
                                  {new Date(ev.event_date + 'T00:00:00').toLocaleDateString(
                                    'pt-BR',
                                    {
                                      day: 'numeric',
                                      month: 'short',
                                    },
                                  )}
                                </span>
                                <span className="text-[10px] font-bold text-red-400">
                                  {daysLate === 1 ? '1 dia' : `${daysLate} dias`} de atraso
                                </span>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  )}
                </div>
                <div className="border-t border-gray-800 p-2">
                  <button
                    onClick={() => {
                      setShowNotifPanel(false);
                      navigate('/agenda');
                    }}
                    className="w-full text-center text-xs text-gray-500 hover:text-ohmega-green transition py-1.5 font-medium"
                  >
                    Abrir Agenda →
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
        <button
          onClick={() => navigate('/profile')}
          className="flex items-center gap-3 pl-5 border-l border-gray-700 hover:opacity-80 transition-opacity cursor-pointer group"
        >
          <div className="text-right hidden md:block">
            <p className="text-sm font-bold capitalize group-hover:text-ohmega-green transition-colors">
              {profile.name || 'Membro'}
            </p>
            <div
              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase border mt-0.5 ${roleBadge.color}`}
            >
              {roleBadge.label}
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center font-bold text-ohmega-dark overflow-hidden shadow-[0_0_10px_rgba(0,255,163,0.3)] group-hover:shadow-[0_0_20px_rgba(0,255,163,0.5)] transition-shadow">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt="Perfil"
                loading="eager"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-lg">{profile.name?.charAt(0).toUpperCase() || 'U'}</span>
            )}
          </div>
        </button>
      </div>
    </header>
  );
}
