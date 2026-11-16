import { DEFAULTS } from "../engine/defaults.js";
import { YEARS, GEEN_PLAFOND } from "../engine/params.js";
import { migrateDuo } from "../engine/duo.js";

/* Schijfgrenzen herstellen die als `null` zijn opgeslagen. De bovengrens
   van de hoogste schijf was ooit `Infinity`, wat JSON.stringify (bij elke
   autosave) stil omzette naar `null` — daarmee rekende die schijf met
   € 0 belasting. Oudere opslag kan die `null` nog bevatten; dit repareert
   hem bij het laden zonder de rest van de schijf aan te raken. */
const repareerBrackets = (brackets) =>
  (brackets || []).map((b) => (Number.isFinite(b.upto) ? b : { ...b, upto: GEEN_PLAFOND }));

/* Standaardlabels van eerdere versies van de app ("Studievoorschot",
   "Oude regeling (SF)", en tussentijds "Studielening 1/2") worden
   bijgewerkt naar de huidige naam. Een label dat de gebruiker zelf heeft
   ingetypt, staat niet in deze lijst en blijft dus ongemoeid. */
const OUDE_LENING_LABELS = {
  Studievoorschot: "Lening 1",
  "Oude regeling (SF)": "Lening 2",
  "Studielening 1": "Lening 1",
  "Studielening 2": "Lening 2",
};
const repareerLeningLabels = (parts) =>
  (parts || []).map((p) => (OUDE_LENING_LABELS[p.label] ? { ...p, label: OUDE_LENING_LABELS[p.label] } : p));

/* ============================================================
   OPGESLAGEN STATE TERUGVOUWEN

   Regel voor hoe opgeslagen invoer zich verhoudt tot de huidige
   structuur: nieuwe velden krijgen hun standaardwaarde, oude invoer
   blijft staan, een schuld uit de tijd van één rentepercentage wordt
   naar leningdelen omgezet, een kapotte schijfgrens wordt hersteld, en
   verouderde standaardlabels worden bijgewerkt. Wijzig hier wat er
   gebeurt met invoer die niet meer bij de huidige vorm van de state
   past.
   ============================================================ */
export function hydrateState(saved) {
  if (!saved) return DEFAULTS;
  const yr = (k) => ({
    zzp: { ...DEFAULTS.years[k].zzp, ...(saved.years?.[k]?.zzp || {}) },
    job: { ...DEFAULTS.years[k].job, ...(saved.years?.[k]?.job || {}) },
    wd: { ...DEFAULTS.years[k].wd, ...(saved.years?.[k]?.wd || {}) },
    lasten: saved.years?.[k]?.lasten || DEFAULTS.years[k].lasten,
    bonussen: saved.years?.[k]?.bonussen || [],
  });
  return {
    ...DEFAULTS,
    ...saved,
    params: YEARS.reduce((acc, k) => {
      const merged = { ...DEFAULTS.params[k], ...(saved.params?.[k] || {}) };
      acc[k] = { ...merged, brackets: repareerBrackets(merged.brackets) };
      return acc;
    }, {}),
    years: YEARS.reduce((acc, k) => {
      acc[k] = yr(k);
      return acc;
    }, {}),
    duo: (() => {
      const migrated = migrateDuo(saved.duo) || DEFAULTS.duo;
      return { ...migrated, parts: repareerLeningLabels(migrated.parts) };
    })(),
    huis: { ...DEFAULTS.huis, ...(saved.huis || {}) },
    potjes: saved.potjes || DEFAULTS.potjes,
  };
}
