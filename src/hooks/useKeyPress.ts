import { useEffect } from 'react';

/**
 * Executa uma callback quando uma tecla específica é pressionada.
 *
 * @param key     - Nome da tecla (ex: 'Escape', 'Enter', 'k')
 * @param handler - Função a executar
 * @param active  - Se false, desativa o listener (padrão: true)
 */
export function useKeyPress(key: string, handler: () => void, active = true) {
  useEffect(() => {
    if (!active) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === key) {
        e.preventDefault();
        handler();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [key, handler, active]);
}
