import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  Calendar as CalendarIcon, Users, Settings, LogOut, Activity,
  FolderKanban, Menu, BarChart3, Megaphone, Archive, Package, TrendingUp,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

export type ActivePage =
  | 'dashboard' | 'comunicados' | 'agenda' | 'almoxarifado'
  | 'pecas' | 'auditoria' | 'membros' | 'profile' | 'stats';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  active: ActivePage;
  profile: any;
  comunicadosBadge?: number;
}

function NavItem({
  icon, text, isOpen, active = false, onClick, badge, disabled = false,
}: {
  icon: React.ReactNode;
  text: string;
  isOpen: boolean;
  active?: boolean;
  onClick?: () => void;
  badge?: number;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={[
        'flex items-center gap-4 w-full px-4 py-3 rounded-lg transition-all duration-150 select-none outline-none',
        active
          ? 'bg-ohmega-green/10 text-ohmega-green font-bold border border-ohmega-green/20'
          : disabled
            ? 'text-gray-700 cursor-not-allowed'
            : 'text-gray-400 hover:bg-[#1e1e1e] hover:text-white active:scale-[0.97] cursor-pointer',
        !isOpen ? 'justify-center' : '',
      ].join(' ')}
    >
      <span className="w-5 h-5 flex-shrink-0 relative">
        {icon}
        {badge != null && badge > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-0.5 bg-red-500 rounded-full text-[9px] flex items-center justify-center font-bold text-white leading-none">
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </span>
      {isOpen && <span className="truncate">{text}</span>}
    </button>
  );
}

export default function Sidebar({ isOpen, onToggle, active, profile, comunicadosBadge }: SidebarProps) {
  const navigate = useNavigate();
  const [internalBadge, setInternalBadge] = useState(comunicadosBadge ?? 0);

  useEffect(() => {
    if (!profile?.id) return;

    // Busca comunicados não lidos (criados depois do último acesso à rota /comunicados)
    const lastSeen = localStorage.getItem('comunicados_last_seen') ?? '1970-01-01';
    supabase.from('comunicados').select('id', { count: 'exact' }).gt('created_at', lastSeen).then(({ count }) => {
      if (active === 'comunicados') {
        localStorage.setItem('comunicados_last_seen', new Date().toISOString());
        setInternalBadge(0);
      } else {
        setInternalBadge(count ?? 0);
      }
    });

    // Realtime: novo comunicado → incrementa badge
    const channel = supabase
      .channel('sidebar-comunicados')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'comunicados' }, () => {
        if (active !== 'comunicados') setInternalBadge(prev => prev + 1);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [profile?.id, active]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const badgeCount = comunicadosBadge ?? internalBadge;
  const canManageMembers = ['admin', 'developer', 'professora', 'secretario'].includes(profile?.role);

  return (
    <aside
      className={`bg-[#161616] border-r border-gray-800 flex flex-col flex-shrink-0 transition-all duration-300 ${isOpen ? 'w-64' : 'w-20'}`}
    >
      {/* Logo */}
      <div className="h-20 flex items-center justify-between px-6 border-b border-gray-800 flex-shrink-0">
        {isOpen && (
          <span className="text-xl font-bold tracking-widest text-ohmega-green select-none">
            OHMEGA
          </span>
        )}
        <button
          onClick={onToggle}
          className="text-gray-400 hover:text-white transition active:scale-90 ml-auto"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
        <NavItem icon={<Activity />}      text="Visão Geral"     isOpen={isOpen} active={active === 'dashboard'}   onClick={() => navigate('/dashboard')} />
        <NavItem icon={<Megaphone />}     text="Comunicados"     isOpen={isOpen} active={active === 'comunicados'} onClick={() => navigate('/comunicados')} badge={badgeCount} />
        <NavItem icon={<CalendarIcon />}  text="Agenda Oficial"  isOpen={isOpen} active={active === 'agenda'}      onClick={() => navigate('/agenda')} />
        <NavItem icon={<Archive />}       text="Almoxarifado"    isOpen={isOpen} active={active === 'almoxarifado'} onClick={() => navigate('/almoxarifado')} />
        <NavItem icon={<FolderKanban />}   text="Projetos e Atividades" isOpen={isOpen} active={active === 'pecas'}  onClick={() => navigate('/projetos')} />
        <NavItem icon={<BarChart3 />}     text="Auditoria"       isOpen={isOpen} active={active === 'auditoria'}   onClick={() => navigate('/auditoria')} />
        {canManageMembers && (
          <NavItem icon={<Users />} text="Gerir Equipe" isOpen={isOpen} active={active === 'membros'} onClick={() => navigate('/membros')} />
        )}
        {profile?.role === 'developer' && (
          <NavItem icon={<TrendingUp />} text="Stats IA" isOpen={isOpen} active={active === 'stats'} onClick={() => navigate('/stats')} />
        )}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-gray-800 space-y-1 flex-shrink-0">
        <NavItem icon={<Settings />} text="Configurações" isOpen={isOpen} active={active === 'profile'} onClick={() => navigate('/profile')} />
        <button
          onClick={handleLogout}
          className={`flex items-center gap-4 w-full px-4 py-3 rounded-lg text-gray-400 hover:bg-red-500/10 hover:text-red-500 transition-all duration-150 active:scale-[0.97] select-none ${!isOpen ? 'justify-center' : ''}`}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {isOpen && <span className="font-semibold">Sair</span>}
        </button>
        {isOpen && (
          <p className="text-[9px] text-gray-800 text-center pt-1 font-mono select-none">
            Ohmega v3.0 · UFMT 2025
          </p>
        )}
      </div>
    </aside>
  );
}

// re-export Package so consumers don't need to import separately
export { Package };
