import { describe, it, expect } from 'vitest';

/**
 * Trava a regra do CLAUDE.md: página com até 300 linhas, sem chamar o Supabase direto e sem
 * `select('*')`. O acesso a dados fica em `src/features/<área>/api.ts`.
 */

const paginas = import.meta.glob('../pages/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const featureFiles = import.meta.glob('../features/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** Páginas que já foram quebradas em api + hooks + componentes. Cresce a cada página que fica pronta. */
const REFATORADAS = [
  'Membros',
  'Comunicados',
  'Almoxarifado',
  'Profile',
  'Login',
  'Projetos',
  'Dashboard',
  'Agenda',
  'ProjetoDetalhe',
];

const LIMITE_DE_LINHAS = 300;
const SUPABASE_DIRETO = /\bsupabase\s*\.\s*(from|rpc|storage|channel)\b/;
const SELECT_ESTRELA = /\.select\(\s*['"`]\*['"`]/;

describe.each(REFATORADAS)('página %s', nome => {
  const source = paginas[`../pages/${nome}.tsx`];

  it('existe', () => {
    expect(source).toBeTruthy();
  });

  it(`tem no máximo ${LIMITE_DE_LINHAS} linhas`, () => {
    expect(source.split('\n').length).toBeLessThanOrEqual(LIMITE_DE_LINHAS);
  });

  it('não chama o Supabase direto nem usa select(*)', () => {
    expect(source).not.toMatch(SUPABASE_DIRETO);
    expect(source).not.toMatch(SELECT_ESTRELA);
  });
});

describe('src/features', () => {
  const arquivos = Object.entries(featureFiles);

  it('tem arquivos para checar', () => {
    expect(arquivos.length).toBeGreaterThan(0);
  });

  it('nenhum arquivo usa select(*): as colunas são listadas', () => {
    const usam = arquivos.filter(([, source]) => SELECT_ESTRELA.test(source)).map(([path]) => path);
    expect(usam).toEqual([]);
  });

  it('só os api.ts falam com tabelas, RPC, storage ou realtime do Supabase', () => {
    const fora = arquivos
      .filter(([path]) => !path.endsWith('/api.ts'))
      .filter(([, source]) => SUPABASE_DIRETO.test(source))
      .map(([path]) => path);
    expect(fora).toEqual([]);
  });
});
