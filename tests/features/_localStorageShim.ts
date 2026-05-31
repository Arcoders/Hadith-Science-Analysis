/**
 * localStorage shim for the node environment (the tests run with --environment=node
 * because jsdom is blocked by the Node version). It must be imported BEFORE the
 * store so that zustand's `persist` middleware captures it when the store is
 * created (ES imports run in order of appearance).
 */
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map<string, string>()
  const mock: Storage = {
    getItem: (k) => (store.has(k) ? store.get(k)! : null),
    setItem: (k, v) => void store.set(k, String(v)),
    removeItem: (k) => void store.delete(k),
    clear: () => store.clear(),
    key: (i) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { value: mock, configurable: true })
}
