/* ============================================================
   FISCALE PARAMETERS PER JAAR

   2026 — geverifieerd tegen Rijksoverheid, Belastingdienst en het
          Belastingplan 2026. Wijzig deze cijfers niet uit het hoofd:
          controleer eerst de bron. Zie CLAUDE.md.
   2027 — het Belastingplan 2027 verschijnt op Prinsjesdag
          (september 2026) en was bij het bouwen nog niet
          gepubliceerd. De 2026-cijfers staan hier als plaatshouder,
          gemarkeerd met verified:false.
   2028 — het Belastingplan 2028 is nog verder weg (Prinsjesdag
          2027). Ook hier gelden de 2026-cijfers als plaatshouder,
          verified:false.
   ============================================================ */

/* Bovengrens van de hoogste schijf: "en alles daarboven" heeft geen
   plafond, maar Infinity overleeft geen JSON — en de hele app-state wordt
   bij elke autosave naar localStorage geserialiseerd via JSON.stringify.
   Daar wordt Infinity stilletjes null, wat de belasting op elk inkomen
   boven schijf 2 op € 0 laat uitkomen (Math.min(y, null) → 0). Een groot
   eindig getal is functioneel hetzelfde voor elk realistisch inkomen en
   overleeft JSON gewoon. */
export const GEEN_PLAFOND = 10_000_000;

export const BASE_2026 = {
  brackets: [
    { upto: 38883, rate: 0.3575 },
    { upto: 78426, rate: 0.3756 },
    { upto: GEEN_PLAFOND, rate: 0.495 },
  ],
  ahkMax: 3115,
  ahkStart: 29736,
  ahkTaper: 0.06398,
  akBands: [
    { upto: 11965, base: 0, from: 0, rate: 0.08324 },
    { upto: 25845, base: 996, from: 11965, rate: 0.31009 },
    { upto: 45592, base: 5300, from: 25845, rate: 0.0195 },
    { upto: 132920, base: 5685, from: 45592, rate: -0.0651 },
  ],
  akZero: 132920,
  akTopStart: 45592,
  mkbVrijstelling: 0.127,
  verified: true,
};

const clone = (p) => ({
  ...p,
  brackets: p.brackets.map((b) => ({ ...b })),
  akBands: p.akBands.map((b) => ({ ...b })),
});

export const YEARS = ["2026", "2027", "2028"];

export const PARAMS = YEARS.reduce((acc, y) => {
  acc[y] = y === "2026" ? clone(BASE_2026) : { ...clone(BASE_2026), verified: false };
  return acc;
}, {});

/* --- fiscale functies; de parameterset gaat altijd expliciet mee --- */
export const box1Tax = (y, P) => {
  let t = 0, prev = 0;
  for (const b of P.brackets) {
    if (y <= prev) break;
    t += (Math.min(y, b.upto) - prev) * b.rate;
    prev = b.upto;
  }
  return Math.max(0, t);
};

export const ahk = (v, P) =>
  v <= P.ahkStart ? P.ahkMax : Math.max(0, P.ahkMax - P.ahkTaper * (v - P.ahkStart));

export const ak = (a, P) => {
  if (a <= 0) return 0;
  if (a > P.akZero) return 0;
  for (const b of P.akBands) if (a <= b.upto) return Math.max(0, b.base + b.rate * (a - b.from));
  return 0;
};

/* De arbeidskorting rekent over het arbeidsinkomen, niet over box 1: loon
   plus winst uit onderneming vóór ondernemersaftrek en
   mkb-winstvrijstelling. Zonder zzp zijn die twee gelijk. Bron:
   Belastingdienst, "Arbeidsinkomen" (geraadpleegd 26-11-2026),
   belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/inkomstenbelasting/heffingskortingen_boxen_tarieven/heffingskortingen/arbeidskorting/inkomen_uit_werk */
export const netTax = (y, P, arbeidsinkomen = y) =>
  Math.max(0, box1Tax(y, P) - ahk(y, P) - ak(arbeidsinkomen, P));

export const marginal = (y, P, step = 100, arbeidsinkomen = y) =>
  (netTax(y + step, P, arbeidsinkomen + step) - netTax(y, P, arbeidsinkomen)) / step;
