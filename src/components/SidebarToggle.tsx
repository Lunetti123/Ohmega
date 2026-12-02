import { Menu } from 'lucide-react';
import { useShell } from './shellState';

/** Botão de menu do cabeçalho das páginas internas: no celular abre e fecha a Sidebar. */
export default function SidebarToggle() {
  const { toggleSidebar } = useShell();
  return (
    <button
      onClick={toggleSidebar}
      className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition mt-0.5"
    >
      <Menu className="w-5 h-5" />
    </button>
  );
}
