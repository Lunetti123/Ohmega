import { Menu } from 'lucide-react';
import { useShell } from './shellState';

interface SidebarToggleProps {
  /** Classes a mais (o espaço de cima é `mt-0.5`; passe `""` quando o cabeçalho já centraliza). */
  className?: string;
}

/** Botão de menu do cabeçalho das páginas internas: no celular abre e fecha a Sidebar. */
export default function SidebarToggle({ className = 'mt-0.5' }: SidebarToggleProps) {
  const { toggleSidebar } = useShell();
  const classes = [
    'md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button onClick={toggleSidebar} className={classes}>
      <Menu className="w-5 h-5" />
    </button>
  );
}
