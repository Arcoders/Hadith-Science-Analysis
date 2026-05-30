/**
 * Shim de localStorage para entorno node (los tests corren con --environment=node
 * porque jsdom está bloqueado por la versión de Node). Debe importarse ANTES
 * que el store para que el middleware `persist` de zustand lo capture al crear
 * el store (los imports ES se ejecutan en orden de aparición).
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
