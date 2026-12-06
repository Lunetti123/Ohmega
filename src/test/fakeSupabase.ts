import { vi } from 'vitest';

/**
 * Supabase de mentira para os testes de api e de página.
 *
 * `from(tabela)` devolve um construtor encadeável (qualquer método devolve o próprio construtor)
 * que, ao ser aguardado, resolve `{ data, error }`. Cada tabela tem uma resposta fixa ou uma função
 * que olha a chamada (operação, colunas, filtros), e todas as chamadas ficam registradas em `calls`.
 */

export interface FakeError {
  message: string;
  code?: string;
}

export interface FakeResult {
  data?: unknown;
  error?: FakeError | null;
}

export interface FakeCall {
  table: string;
  op: 'select' | 'insert' | 'update' | 'delete' | 'upsert';
  /** Colunas do `select`, ou do `select` encadeado depois de uma escrita. */
  columns?: string;
  /** Corpo do insert, update ou upsert. */
  payload?: unknown;
  /** Filtros e ordenações, na ordem: `['eq', 'id', 'u1']`, `['order', 'created_at', { ascending: true }]`. */
  filters: unknown[][];
}

/** Uma função pode devolver uma Promise, para o teste segurar a resposta e ver a tela antes dela. */
type Responder = FakeResult | ((call: FakeCall) => FakeResult | Promise<FakeResult>);

interface AuthResult {
  data: { user: { id: string; email?: string } | null; session: { access_token: string } | null };
  error: FakeError | null;
}

interface FakeChannel {
  on: (
    type: string,
    filter: { event: string; table: string; schema?: string },
    callback: (payload: unknown) => void,
  ) => FakeChannel;
  subscribe: () => FakeChannel;
}

interface RealtimeSubscription {
  channel: FakeChannel;
  name: string;
  event: string;
  table: string;
  callback: (payload: unknown) => void;
}

export function createFakeSupabase() {
  const responders = new Map<string, Responder>();
  const calls: FakeCall[] = [];
  const subscriptions: RealtimeSubscription[] = [];
  const uploads: { bucket: string; path: string; file: unknown; options?: unknown }[] = [];
  let uploadError: FakeError | null = null;

  function from(table: string) {
    const call: FakeCall = { table, op: 'select', filters: [] };
    calls.push(call);
    let single = false;

    const settle = async () => {
      const responder = responders.get(table);
      const result = typeof responder === 'function' ? await responder(call) : (responder ?? {});
      let data = result.data ?? null;
      if (single && Array.isArray(data)) data = data[0] ?? null;
      return { data, error: result.error ?? null };
    };

    const builder: object = new Proxy(
      {},
      {
        get(_target, prop) {
          if (prop === 'then') {
            return (
              onFulfilled?: (value: unknown) => unknown,
              onRejected?: (reason: unknown) => unknown,
            ) => settle().then(onFulfilled, onRejected);
          }
          if (typeof prop !== 'string') return undefined;
          return (...args: unknown[]) => {
            switch (prop) {
              case 'insert':
              case 'update':
              case 'delete':
              case 'upsert':
                call.op = prop;
                call.payload = args[0];
                break;
              case 'select':
                call.columns = args[0] as string | undefined;
                break;
              case 'single':
              case 'maybeSingle':
                single = true;
                break;
              default:
                call.filters.push([prop, ...args]);
            }
            return builder;
          };
        },
      },
    );
    return builder;
  }

  function channel(name: string): FakeChannel {
    const fake: FakeChannel = {
      on: (_type, filter, callback) => {
        subscriptions.push({
          channel: fake,
          name,
          event: filter.event,
          table: filter.table,
          callback,
        });
        return fake;
      },
      subscribe: () => fake,
    };
    return fake;
  }

  const client = {
    from,
    channel,
    removeChannel: vi.fn((removed: FakeChannel) => {
      for (let i = subscriptions.length - 1; i >= 0; i--) {
        if (subscriptions[i].channel === removed) subscriptions.splice(i, 1);
      }
    }),
    auth: {
      getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
      updateUser: vi.fn(async (): Promise<{ error: FakeError | null }> => ({ error: null })),
      signInWithPassword: vi.fn(
        async (): Promise<AuthResult> => ({
          data: { user: null, session: null },
          error: null,
        }),
      ),
      signUp: vi.fn(
        async (): Promise<AuthResult> => ({
          data: { user: null, session: null },
          error: null,
        }),
      ),
      resetPasswordForEmail: vi.fn(
        async (): Promise<{ error: FakeError | null }> => ({
          error: null,
        }),
      ),
      signOut: vi.fn(async (): Promise<{ error: FakeError | null }> => ({ error: null })),
    },
    storage: {
      from: (bucket: string) => ({
        upload: async (path: string, file: unknown, options?: unknown) => {
          uploads.push({ bucket, path, file, options });
          return { error: uploadError };
        },
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://arquivos.test/${bucket}/${path}` },
        }),
      }),
    },
  };

  return {
    client,
    calls,
    /** Resposta de uma tabela: um valor fixo ou uma função que olha a chamada. */
    setTable(table: string, responder: Responder) {
      responders.set(table, responder);
    },
    /** Chamadas feitas a uma tabela, na ordem (opcionalmente só de uma operação). */
    callsTo(table: string, op?: FakeCall['op']) {
      return calls.filter(call => call.table === table && (!op || call.op === op));
    },
    /**
     * Dispara um evento do realtime (`INSERT`, `UPDATE` ou `DELETE`) para quem assinou a tabela
     * com esse evento ou com `'*'`. Como no Supabase de verdade, o payload chega com `eventType`.
     */
    emitRealtime(event: string, table: string, payload: unknown) {
      const full =
        typeof payload === 'object' && payload !== null
          ? { eventType: event, ...payload }
          : payload;
      subscriptions
        .filter(sub => (sub.event === event || sub.event === '*') && sub.table === table)
        .forEach(sub => sub.callback(full));
    },
    /** Assinaturas de realtime que continuam ativas. */
    get activeSubscriptions() {
      return subscriptions.length;
    },
    /** Arquivos enviados ao storage, na ordem. */
    uploads,
    /** Faz os próximos envios ao storage falharem com este erro (`null` volta ao normal). */
    failUploadsWith(error: FakeError | null) {
      uploadError = error;
    },
    reset() {
      responders.clear();
      calls.length = 0;
      subscriptions.length = 0;
      uploads.length = 0;
      uploadError = null;
    },
  };
}

/** Instância única, compartilhada entre o `vi.mock('../lib/supabase')` e o teste. */
export const fakeSupabase = createFakeSupabase();
