import { useEffect, useRef } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
import {
  Activity, Megaphone, CalendarDays, Archive, FolderKanban,
  BarChart3, Users, Sparkles, Settings, Wrench, FileText, CalendarClock,
} from 'lucide-react';
import { useCommandPaletteStore } from '../stores/useCommandPaletteStore';

const PAGES = [
  { label: 'Visão Geral',          path: '/dashboard',    icon: <Activity className="w-4 h-4" /> },
  { label: 'Comunicados',          path: '/comunicados',  icon: <Megaphone className="w-4 h-4" /> },
  { label: 'Agenda Oficial',       path: '/agenda',       icon: <CalendarDays className="w-4 h-4" /> },
  { label: 'Almoxarifado',         path: '/almoxarifado', icon: <Archive className="w-4 h-4" /> },
  { label: 'Projetos e Atividades',path: '/projetos',     icon: <FolderKanban className="w-4 h-4" /> },
  { label: 'Auditoria',            path: '/auditoria',    icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Gerir Equipe',         path: '/membros',      icon: <Users className="w-4 h-4" /> },
  { label: 'Atualizações',         path: '/atualizacoes', icon: <Sparkles className="w-4 h-4" /> },
  { label: 'Configurações',        path: '/profile',      icon: <Settings className="w-4 h-4" /> },
  { label: 'Agendar Laboratório',  path: '/agendamento',  icon: <CalendarClock className="w-4 h-4" /> },
  { label: 'Infraestrutura Pública', path: '/infraestrutura', icon: <Wrench className="w-4 h-4" /> },
  { label: 'Regras e Regimento',   path: '/regras',       icon: <FileText className="w-4 h-4" /> },
];

export default function CommandPalette() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const open = useCommandPaletteStore(state => state.isOpen);
  const onClose = useCommandPaletteStore(state => state.close);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  function go(path: string) {
    navigate(path);
    onClose();
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[18vh] bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Paleta de comandos"
    >
      <div
        className="w-full max-w-lg mx-4 bg-[#1c1c1c] border border-gray-700 rounded-2xl shadow-2xl overflow-hidden animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <Command>
          {/* Input */}
          <div className="flex items-center gap-3 px-4 border-b border-gray-800">
            <svg className="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
            </svg>
            <Command.Input
              ref={inputRef}
              placeholder="Ir para..."
              className="flex-1 bg-transparent text-white placeholder-gray-500 py-4 outline-none text-sm"
            />
            <kbd className="hidden sm:inline text-gray-600 text-xs border border-gray-700 rounded px-1.5 py-0.5">Esc</kbd>
          </div>

          {/* Results */}
          <Command.List className="max-h-72 overflow-y-auto p-2">
            <Command.Empty className="text-gray-500 text-sm text-center py-8">
              Nenhum resultado encontrado.
            </Command.Empty>

            <Command.Group
              heading={
                <span className="text-gray-600 text-[10px] uppercase tracking-widest px-2 mb-1 block">
                  Páginas
                </span>
              }
            >
              {PAGES.map(page => (
                <Command.Item
                  key={page.path}
                  value={page.label}
                  onSelect={() => go(page.path)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-300 hover:text-white data-[selected=true]:bg-white/5 data-[selected=true]:text-white cursor-pointer text-sm transition-colors"
                >
                  <span className="text-gray-500">{page.icon}</span>
                  {page.label}
                  <span className="ml-auto text-gray-700 text-xs">↵</span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>

          {/* Footer */}
          <div className="border-t border-gray-800 px-4 py-2 flex items-center gap-4 text-gray-600 text-xs">
            <span><kbd className="border border-gray-700 rounded px-1">↑↓</kbd> navegar</span>
            <span><kbd className="border border-gray-700 rounded px-1">↵</kbd> abrir</span>
            <span><kbd className="border border-gray-700 rounded px-1">Esc</kbd> fechar</span>
          </div>
        </Command>
      </div>
    </div>
  );
}
