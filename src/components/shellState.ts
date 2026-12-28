import { createContext, useContext } from 'react';
import type { ActivePage } from './Sidebar';

export interface ShellContextValue {
  /** A Sidebar está aberta (no celular ela é uma gaveta; no desktop, aberta ou recolhida). */
  sidebarOpen: boolean;
  /** Abre ou fecha a Sidebar. O botão de menu do cabeçalho de cada página chama isto. */
  toggleSidebar: () => void;
}

export const ShellContext = createContext<ShellContextValue | null>(null);

/** Estado do AppShell. Só funciona em páginas renderizadas dentro dele. */
export function useShell(): ShellContextValue {
  const value = useContext(ShellContext);
  if (!value) {
    throw new Error('useShell precisa ser usado dentro de <AppShell>.');
  }
  return value;
}

/** Primeiro trecho da rota -> item da Sidebar que fica marcado. */
const ACTIVE_BY_SEGMENT = new Map<string, ActivePage>([
  ['dashboard', 'dashboard'],
  ['comunicados', 'comunicados'],
  ['agenda', 'agenda'],
  ['almoxarifado', 'almoxarifado'],
  ['horas', 'horas'],
  ['projetos', 'pecas'], // vale para /projetos e para /projetos/:id
  ['auditoria', 'auditoria'],
  ['membros', 'membros'],
  ['profile', 'profile'],
  ['atualizacoes', 'atualizacoes'],
  ['agendamento', 'agendamento'],
  ['regras', 'regras'],
]);

/**
 * Páginas que rolam por dentro: a moldura tem a altura da janela, a Sidebar fica parada (o menu
 * rola dentro dela) e só o conteúdo da página rola. As demais crescem com o conteúdo e rolam com
 * o documento.
 */
const FIXED_HEIGHT_PAGES: ReadonlySet<ActivePage> = new Set<ActivePage>(['atualizacoes']);

/** A rota usa a moldura de altura fixa (ver FIXED_HEIGHT_PAGES). */
export function isFixedHeightPage(pathname: string): boolean {
  const active = getActivePage(pathname);
  return active !== null && FIXED_HEIGHT_PAGES.has(active);
}

/** Item da Sidebar que corresponde à rota. Rota que não está no menu devolve null. */
export function getActivePage(pathname: string): ActivePage | null {
  const segment = pathname.split('/')[1] ?? '';
  return ACTIVE_BY_SEGMENT.get(segment.toLowerCase()) ?? null;
}
