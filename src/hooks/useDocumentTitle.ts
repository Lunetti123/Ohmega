import { useEffect } from 'react';

/**
 * Atualiza o título da aba do browser para cada página.
 * Melhora SEO e ajuda o usuário a identificar a aba.
 */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    const prev = document.title;
    document.title = title ? `${title} — Ohmega` : 'Ohmega — Gestão de Projetos UFMT';
    return () => { document.title = prev; };
  }, [title]);
}
