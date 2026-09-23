import { useEffect, useState } from "react";
import { storage } from "../lib/storage.js";

/* ============================================================
   PERSISTENTIE

   Laadt opgeslagen state bij het opstarten via de opslag-shim
   (window.storage in een artifact, localStorage lokaal), en slaat
   wijzigingen daarna gedebouncet weer op. `hydrate` vouwt oude of
   onvolledige opslag terug op de huidige structuur. Wijzig hier
   wanneer en hoe er wordt geladen en opgeslagen — niet wat er wordt
   opgeslagen, dat blijft aan de aanroeper.
   ============================================================ */
export function usePersistedState(key, defaults, hydrate) {
  const [state, setState] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const raw = await storage.get(key);
        if (raw) setState(hydrate(JSON.parse(raw)));
      } catch (e) {
        /* nog niets opgeslagen, of onleesbaar: begin met de standaardwaarden */
      } finally {
        setLoaded(true);
      }
    })();
  }, [key]);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(async () => {
      try {
        await storage.set(key, JSON.stringify(state));
        setStatus("opgeslagen");
        setTimeout(() => setStatus(""), 1600);
      } catch (e) {
        setStatus("opslaan mislukt");
      }
    }, 700);
    return () => clearTimeout(t);
  }, [state, loaded, key]);

  return [state, setState, status];
}
