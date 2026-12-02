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

type Responder = FakeResult | ((call: FakeCall) => FakeResult);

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

  function from(table: string) {
    const call: FakeCall = { table, op: 'select', filters: [] };
    calls.push(call);
    let single = false;

    const settle = () => {
      const responder = responders.get(table);
      const result = typeof responder === 'function' ? responder(call) : (responder ?? {});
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
            ) => Promise.resolve(settle()).then(onFulfilled, onRejected);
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
    },
    storage: {
      from: () => ({
        upload: vi.fn(async () => ({ error: null })),
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://arquivos.test/${path}` } }),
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
    /** Dispara um evento do realtime (`INSERT`, `UPDATE` ou `DELETE`) para quem assinou a tabela. */
    emitRealtime(event: string, table: string, payload: unknown) {
      subscriptions
        .filter(sub => sub.event === event && sub.table === table)
        .forEach(sub => sub.callback(payload));
    },
    /** Assinaturas de realtime que continuam ativas. */
    get activeSubscriptions() {
      return subscriptions.length;
    },
    reset() {
      responders.clear();
      calls.length = 0;
      subscriptions.length = 0;
    },
  };
}

/** Instância única, compartilhada entre o `vi.mock('../lib/supabase')` e o teste. */
export const fakeSupabase = createFakeSupabase();
