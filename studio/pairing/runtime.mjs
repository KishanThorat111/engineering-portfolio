import { Miniflare } from 'miniflare';
import { readFileSync } from 'node:fs';

// Local workerd only. SQLite storage is transient across preview restarts.
export function createRuntime(desktop, phone, ttl = 600_000) {
  const gate = crypto.randomUUID();
  const runtime = new Miniflare({
    host: '127.0.0.1',
    port: 0,
    cf: false,
    enableDevRegistry: false,
    telemetry: { enabled: false },
    logRequests: false,
    workers: [
      {
        config: {
          name: 'pairing',
          compatibilityDate: '2026-12-01',
          manifest: {
            mainModule: 'worker.mjs',
            modules: {
              'worker.mjs': {
                type: 'esm',
                contents: readFileSync(new URL('./worker.mjs', import.meta.url), 'utf8'),
              },
            },
          },
          env: {
            ROOMS: { type: 'durable-object', worker: 'pairing', exportName: 'PairRoom' },
            DESKTOP: { type: 'text', value: desktop },
            PHONE: { type: 'text', value: phone },
            TTL_MS: { type: 'text', value: String(ttl) },
            GATE: { type: 'text', value: gate },
          },
          exports: { PairRoom: { type: 'durable-object', storage: 'sqlite' } },
        },
      },
    ],
  });
  function dispatch(path, origin, key) {
    return runtime.dispatchFetch(desktop + path, {
      method: key ? 'GET' : 'POST',
      headers: { origin, 'x-gate': gate, ...(key && { upgrade: 'websocket', 'x-key': key }) },
    });
  }
  return { runtime, dispatch };
}
