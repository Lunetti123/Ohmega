import { useNavigate } from 'react-router-dom';
import { useEffect, useRef, memo } from 'react';
import {
  Calendar as CalendarIcon, Users, LogOut, Activity,
  FolderKanban, Menu, BarChart3, Megaphone, Archive, Sparkles,
  User as UserIcon, Clock, BookOpen, ArrowLeft
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../features/auth/useAuth';
import { useNotificationStore } from '../stores/useNotificationStore';
import { useCommandPaletteStore } from '../stores/useCommandPaletteStore';
import { changelog } from '../data/changelog';
import { canManageHours, canManageMembers } from '../lib/permissions';
import {
  GUEST_EVALUATION_PROFILE,
  isGuestProfile,
  isPublicEvaluationMode,
} from '../lib/publicMode';
import Logo from './Logo';

export type ActivePage =
  | 'dashboard' | 'comunicados' | 'agenda' | 'almoxarifado' | 'horas'
  | 'pecas' | 'auditoria' | 'membros' | 'profile' | 'atualizacoes'
  | 'agendamento' | 'regras';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  active: ActivePage | null;
  comunicadosBadge?: number;
}

const NavItem = memo(function NavItem({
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
});

export default function Sidebar({ isOpen, onToggle, active, comunicadosBadge }: SidebarProps) {
  const navigate = useNavigate();
  const { status, profile, signOut } = useAuth();
  const openCommandPalette = useCommandPaletteStore(state => state.open);
  const {
    unreadComunicados, unseenUpdates,
    loadUnreadComunicados, refreshUpdatesBadge,
    markComunicadosRead, markUpdatesRead,
  } = useNotificationStore();

  const isPublicVisitor =
    isPublicEvaluationMode() && (status !== 'authenticated' || isGuestProfile(profile));
  const effectiveProfile =
    profile ?? (isPublicEvaluationMode() ? GUEST_EVALUATION_PROFILE : null);

  // Página ativa lida pelo canal de realtime, que não pode ser refeito a cada navegação.
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // Badge de comunicados: recalcula a cada página (na de comunicados, zera).
  useEffect(() => {
    if (status !== 'authenticated' || !profile?.id || isGuestProfile(profile)) return;

    if (active === 'comunicados') {
      markComunicadosRead(profile.id);
    } else {
      loadUnreadComunicados(profile.id, localStorage.getItem('comunicados_last_seen'));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, profile?.id, active]);

  // Realtime: uma assinatura por usuário, que dura enquanto a Sidebar existe. Refazê-la a cada
  // rota não funciona: o canal antigo ainda está saindo e o realtime-js o devolve no lugar do novo.
  useEffect(() => {
    if (status !== 'authenticated' || !profile?.id || isGuestProfile(profile)) return;
    const userId = profile.id;

    const channel = supabase
      .channel('sidebar-comunicados')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'comunicados' }, () => {
        if (activeRef.current !== 'comunicados') {
          loadUnreadComunicados(userId, localStorage.getItem('comunicados_last_seen'));
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, profile?.id]);

  // Badge de atualizações não vistas
  useEffect(() => {
    if (active === 'atualizacoes') {
      markUpdatesRead();
    } else {
      refreshUpdatesBadge();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  // Fecha sidebar ao navegar (em mobile)
  const goTo = (path: string) => {
    navigate(path);
    // Fecha em mobile (largura < 768px)
    if (window.innerWidth < 768) onToggle();
  };

  const badgeCount = isPublicVisitor ? 0 : (comunicadosBadge ?? unreadComunicados);
  const showHours = canManageHours(effectiveProfile?.role);
  const showMembers = canManageMembers(effectiveProfile?.role);

  return (
    <>
      {/* Backdrop — visível apenas em mobile quando sidebar aberta */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={onToggle}
        />
      )}

      <aside
        className={[
          'bg-[#161616] border-r border-gray-800 flex flex-col flex-shrink-0 transition-all duration-300',
          // Mobile: posição fixa como drawer lateral
          'fixed inset-y-0 left-0 z-50',
          // Desktop: posição relativa no flex layout
          'md:relative md:z-auto md:translate-x-0',
          // Mobile: mostrar/esconder com translate
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
          // Largura: aberto = 64, fechado em desktop = 20
          isOpen ? 'w-64' : 'w-64 md:w-20',
        ].join(' ')}
      >
        {/* Logo */}
        <div
          className={[
            'h-16 md:h-20 flex items-center justify-between border-b border-gray-800 flex-shrink-0',
            // Recolhida (só no desktop): símbolo em cima e botão embaixo, para caber nos 80 px da barra
            isOpen ? 'px-4 md:px-6' : 'px-4 md:flex-col md:justify-center md:gap-2 md:px-0',
          ].join(' ')}
        >
          <Logo variant={isOpen ? 'full' : 'symbol'} size={isOpen ? 34 : 28} />
          <button
            onClick={onToggle}
            aria-label={isOpen ? 'Recolher menu' : 'Abrir menu'}
            className={`text-gray-400 hover:text-white transition active:scale-90 ${isOpen ? 'ml-auto' : 'ml-auto md:ml-0'}`}
          >
            <Menu className="w-5 h-5 md:w-6 md:h-6" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 md:py-6 px-3 space-y-1 overflow-y-auto">
          <NavItem icon={<Activity />}      text="Visão Geral"          isOpen={isOpen} active={active === 'dashboard'}    onClick={() => goTo('/dashboard')} />
          <NavItem icon={<Megaphone />}     text="Comunicados"          isOpen={isOpen} active={active === 'comunicados'}  onClick={() => goTo('/comunicados')} badge={badgeCount} />
          <NavItem icon={<CalendarIcon />}  text="Agenda Oficial"       isOpen={isOpen} active={active === 'agenda'}       onClick={() => goTo('/agenda')} />
          <NavItem icon={<Archive />}       text="Almoxarifado"         isOpen={isOpen} active={active === 'almoxarifado'} onClick={() => goTo('/almoxarifado')} />
          {showHours && (
            <NavItem icon={<Clock />}       text="Gestão de Horas"     isOpen={isOpen} active={active === 'horas'}        onClick={() => goTo('/horas')} />
          )}
          <NavItem icon={<FolderKanban />}  text="Projetos e Atividades" isOpen={isOpen} active={active === 'pecas'}       onClick={() => goTo('/projetos')} />
          <NavItem icon={<BarChart3 />}     text="Auditoria"            isOpen={isOpen} active={active === 'auditoria'}    onClick={() => goTo('/auditoria')} />
          {showMembers && (
            <NavItem icon={<Users />} text="Gerir Equipe"isOpen={isOpen} active={active === 'membros'} onClick={() => goTo('/membros')} />
          )}
          <NavItem icon={<Sparkles />} text="Atualizações" isOpen={isOpen} active={active === 'atualizacoes'} onClick={() => goTo('/atualizacoes')} badge={unseenUpdates} />

          <div className="pt-2 mt-2 border-t border-gray-800/80 space-y-1">
            {isOpen && (
              <p className="px-4 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-600 select-none">
                Acesso Institucional
              </p>
            )}
            <NavItem icon={<Clock />} text="Agendar Laboratório" isOpen={isOpen} active={active === 'agendamento'} onClick={() => goTo('/agendamento')} />
            <NavItem icon={<BookOpen />} text="Site e Regimento" isOpen={isOpen} active={active === 'regras'} onClick={() => goTo('/regras')} />
          </div>
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-gray-800 space-y-1 flex-shrink-0">
          {isPublicVisitor ? (
            <>
              <div
                title="Acesso Público"
                className={`flex items-center gap-3 w-full px-4 py-2.5 rounded-lg bg-ohmega-green/10 border border-ohmega-green/25 text-ohmega-green select-none ${!isOpen ? 'justify-center px-2' : ''}`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-ohmega-green flex-shrink-0" aria-hidden="true" />
                {isOpen && <span className="text-xs font-bold uppercase tracking-wider">Acesso Público</span>}
              </div>
              <button
                type="button"
                onClick={() => goTo('/')}
                className={`flex items-center gap-4 w-full px-4 py-3 rounded-lg text-gray-300 hover:bg-[#1e1e1e] hover:text-white transition-all duration-150 active:scale-[0.97] select-none cursor-pointer ${!isOpen ? 'justify-center' : ''}`}
              >
                <ArrowLeft className="w-5 h-5 flex-shrink-0" />
                {isOpen && <span className="font-semibold">Voltar ao Início</span>}
              </button>
            </>
          ) : (
            <>
              <NavItem icon={<UserIcon />} text="Meu Perfil" isOpen={isOpen} active={active === 'profile'} onClick={() => goTo('/profile')} />
              <button
                onClick={handleLogout}
                className={`flex items-center gap-4 w-full px-4 py-3 rounded-lg text-gray-400 hover:bg-red-500/10 hover:text-red-500 transition-all duration-150 active:scale-[0.97] select-none ${!isOpen ? 'justify-center' : ''}`}
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                {isOpen && <span className="font-semibold">Sair</span>}
              </button>
            </>
          )}
          {isOpen && (
            <>
              <button
                onClick={openCommandPalette}
                className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-gray-700 hover:text-gray-500 hover:bg-[#1e1e1e] transition text-[10px] font-mono select-none"
                title="Abrir paleta de comandos"
              >
                <span>Paleta de comandos</span>
                <span className="flex items-center gap-1">
                  <kbd className="border border-gray-800 rounded px-1">Ctrl</kbd>
                  <kbd className="border border-gray-800 rounded px-1">K</kbd>
                </span>
              </button>
              <p className="text-[9px] text-gray-800 text-center pt-0.5 font-mono select-none">
                Ohmega v{changelog[0]?.version} · UFMT {new Date().getFullYear()}
              </p>
            </>
          )}
        </div>
      </aside>
    </>
  );
}


