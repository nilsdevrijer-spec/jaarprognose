/* Opslag-shim.
   In een Claude-artifact bestaat window.storage (async, gedeeld/persoonlijk).
   Lokaal in de browser bestaat dat niet; dan valt hij terug op localStorage.
   Zo draait dezelfde code in beide omgevingen zonder aanpassing. */

const heeftClaudeStorage = () =>
  typeof window !== "undefined" && window.storage && typeof window.storage.get === "function";

export const storage = {
  async get(key) {
    if (heeftClaudeStorage()) {
      const r = await window.storage.get(key);
      return r ? r.value : null;
    }
    if (typeof localStorage !== "undefined") return localStorage.getItem(key);
    return null;
  },

  async set(key, value) {
    if (heeftClaudeStorage()) return window.storage.set(key, value);
    if (typeof localStorage !== "undefined") return localStorage.setItem(key, value);
  },

  async remove(key) {
    if (heeftClaudeStorage()) return window.storage.delete(key);
    if (typeof localStorage !== "undefined") return localStorage.removeItem(key);
  },
};
