/**
 * Tipos e utilitários comuns às funções de `src/features/<área>/api.ts`.
 *
 * Elas devolvem o mesmo par `{ data, error }` do Supabase, só que com `data` já no tipo da linha
 * (o cliente ainda não tem os tipos do banco gerados). Assim a tela decide o que fazer com o erro,
 * como já fazia quando chamava o cliente direto.
 */

/** Erro de uma chamada ao banco, só com o que as telas usam. */
export interface DbError {
  message: string;
  code?: string;
}

/** Resposta de uma consulta ou de uma escrita que devolve linha(s). */
export interface DbResponse<T> {
  data: T | null;
  error: DbError | null;
}

/** Resposta de uma escrita que não devolve linha. */
export interface DbWrite {
  error: DbError | null;
}

/** Texto de um erro pego num `catch`: Error, erro do banco (que só tem `message`) ou qualquer coisa jogada. */
export function errorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return String(error);
}
