/**
 * Quais comunicados esta pessoa já leu. Fica no navegador (localStorage), não no banco, e a
 * Sidebar lê `comunicados_last_seen` para mostrar o aviso de novidade.
 */

const READ_KEY = 'comunicados_read';
const LAST_SEEN_KEY = 'comunicados_last_seen';

export function getReadIds(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(READ_KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}

export function markRead(id: string): void {
  markAllRead([id]);
}

export function markAllRead(ids: string[]): void {
  const set = getReadIds();
  ids.forEach(id => set.add(id));
  localStorage.setItem(READ_KEY, JSON.stringify([...set]));
}

/** Guarda o momento da última visita à página (a Sidebar usa para contar os novos). */
export function markLastSeenNow(): void {
  localStorage.setItem(LAST_SEEN_KEY, new Date().toISOString());
}
