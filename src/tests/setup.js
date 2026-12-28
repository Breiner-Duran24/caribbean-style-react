import "@testing-library/jest-dom/vitest";

// Node 25+ trae un localStorage experimental que, sin archivo, queda sin definir y
// tapa el de jsdom. Si pasa, ponemos uno en memoria para que las pruebas funcionen igual.
if (typeof globalThis.localStorage === "undefined" || typeof globalThis.localStorage?.clear !== "function") {
  const datos = new Map();
  const memoria = {
    getItem: (k) => (datos.has(String(k)) ? datos.get(String(k)) : null),
    setItem: (k, v) => void datos.set(String(k), String(v)),
    removeItem: (k) => void datos.delete(String(k)),
    clear: () => datos.clear(),
    key: (i) => [...datos.keys()][i] ?? null,
    get length() { return datos.size; },
  };
  Object.defineProperty(globalThis, "localStorage", { value: memoria, configurable: true, writable: true });
  if (typeof window !== "undefined") Object.defineProperty(window, "localStorage", { value: memoria, configurable: true, writable: true });
}
