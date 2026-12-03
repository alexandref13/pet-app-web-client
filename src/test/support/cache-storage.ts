// Dublê da Cache API (CacheStorage) e de respostas de imagem para o teste do service worker (public/sw.js).
// A ordem de keys() é a de inserção, e put numa chave existente remove e reinsere no fim, como o navegador.
type KeyLike = string | { url: string };

function toUrl(key: KeyLike): string {
  return typeof key === 'string' ? key : key.url;
}

export type FakeResponse = {
  status: number;
  type: ResponseType;
  headers: Headers;
  body: string;
  clone: ReturnType<typeof vi.fn>;
};

type ImageResponseOptions = { status?: number; type?: ResponseType; contentType?: string | null; body?: string };

// Objeto simples, não Response: um Response real sempre tem type 'default'
export function makeImageResponse({
  status = 200,
  type = 'basic',
  contentType = 'image/jpeg',
  body = 'bytes',
}: ImageResponseOptions = {}): FakeResponse {
  const response: FakeResponse = {
    status,
    type,
    body,
    headers: new Headers(contentType === null ? {} : { 'Content-Type': contentType }),
    clone: vi.fn(() => ({ ...response, clone: vi.fn(() => response) })),
  };
  return response;
}

export type FailSwitches = {
  failOpen: boolean;
  failMatch: boolean;
  failPut: boolean;
  failKeys: boolean;
  failDelete: boolean;
  // Enquanto houver uma promessa aqui, put começa (e é contado) mas só termina quando ela resolve
  putGate: Promise<void> | null;
};

export class FakeCache {
  readonly entries = new Map<string, FakeResponse>();
  putStarted = 0;
  readonly switches: FailSwitches;

  constructor(switches: FailSwitches) {
    this.switches = switches;
  }

  async match(key: KeyLike): Promise<FakeResponse | undefined> {
    if (this.switches.failMatch) throw new Error('match falhou');
    return this.entries.get(toUrl(key));
  }

  async put(key: KeyLike, response: FakeResponse): Promise<void> {
    this.putStarted += 1;
    if (this.switches.putGate) await this.switches.putGate;
    if (this.switches.failPut) throw new DOMException('cheio', 'QuotaExceededError');
    const url = toUrl(key);
    this.entries.delete(url);
    this.entries.set(url, response);
  }

  async keys(): Promise<{ url: string }[]> {
    if (this.switches.failKeys) throw new Error('keys falhou');
    return [...this.entries.keys()].map((url) => ({ url }));
  }

  async delete(key: KeyLike): Promise<boolean> {
    if (this.switches.failDelete) throw new Error('delete falhou');
    return this.entries.delete(toUrl(key));
  }
}

export function createFakeCacheStorage() {
  const caches = new Map<string, FakeCache>();
  const switches: FailSwitches = { failOpen: false, failMatch: false, failPut: false, failKeys: false, failDelete: false, putGate: null };
  return {
    switches,
    caches,
    open: vi.fn(async (name: string) => {
      if (switches.failOpen) throw new Error('open falhou');
      let cache = caches.get(name);
      if (!cache) {
        cache = new FakeCache(switches);
        caches.set(name, cache);
      }
      return cache;
    }),
    keys: vi.fn(async () => {
      if (switches.failKeys) throw new Error('caches.keys falhou');
      return [...caches.keys()];
    }),
    delete: vi.fn(async (name: string) => caches.delete(name)),
    has: async (name: string) => caches.has(name),
  };
}
