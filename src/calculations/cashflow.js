import { clamp } from "../engine/format.js";
import { bonusBedragInMaand } from "../rules/bonus.js";
import { vandaag } from "../utils/date.js";
import { YEARS } from "../engine/params.js";

/* ============================================================
   KASSTROOM — vanaf nu tot eind laatste modeljaar

   Bouwt de maand-voor-maand ledger op: loon, zzp, winstdeling,
   vakantiegeld en de aanslag over het vorige jaar, minus vaste
   lasten en studieschuld. Begint bij de huidige maand, niet bij
   januari — maanden die al voorbij zijn, zijn al verwerkt in het
   spaarsaldo dat je nu invult, en zouden dubbel tellen als ze hier
   nog een keer meetellen. Wijzig hier hoe de spaarprognose wordt
   opgebouwd.
   ============================================================ */
export function computeCashflow(s, perYear, duoMaand, now = new Date()) {
  const potTotaal = s.potjes.reduce((a, p) => a + (+p.amount || 0), 0);
  const potDoel = s.potjes.reduce((a, p) => a + (+p.doel || 0), 0);

  const { jaar: huidigJaar, maand: huidigeMaand } = vandaag(now);

  const ledger = [];
  let saldoLopend = potTotaal;

  YEARS.forEach((jaarKey, idx) => {
    const jaarNum = +jaarKey;
    if (jaarNum < huidigJaar) return; // dit jaar is al helemaal voorbij

    const cy = perYear[jaarKey];
    const y = s.years[jaarKey];
    const vorig = idx > 0 ? perYear[YEARS[idx - 1]] : null;
    const startMaand = jaarNum === huidigJaar ? huidigeMaand : 1;

    for (let m = startMaand; m <= 12; m++) {
      let inkomen = 0;
      const posten = [];

      if (cy.maanden > 0 && m >= cy.start && m <= cy.eind) {
        inkomen += cy.nettoLoonMaand;
        posten.push("loon");
      }

      /* zzp: in het lopende jaar is alles vanaf nu nog te verdienen omzet
         (prognose) — wat al gerealiseerd is, zit al in je huidige
         spaarsaldo. Een volledig toekomstig jaar spreidt het jaartotaal
         gelijkmatig over de 12 maanden.

         Zolang er nog geen loondienst is, gaat die omzet niet naar sparen —
         die dekt kosten, belasting en levensonderhoud. Pas vanaf de
         startmaand van de loondienst telt zzp-omzet hier mee. Is er geen
         loondienst dit jaar, dan geldt die grens niet. */
      const resterendeMaanden = 13 - huidigeMaand;
      const zzpTeltVanaf = y.job.active ? cy.start : 1;
      const z =
        m < zzpTeltVanaf
          ? 0
          : jaarNum === huidigJaar
            ? (+y.zzp.forecastRevenue - +y.zzp.forecastCosts) / resterendeMaanden
            : (cy.omzet - cy.kosten) / 12;
      if (z > 0) {
        inkomen += z;
        posten.push("zzp");
      }

      /* winstdeling: jaarlijks of per kwartaal, netto na bijzonder tarief */
      if (cy.wdInJaar > 0) {
        const netWd = cy.wdInJaar * (1 - cy.bijzonderTarief);
        if (y.wd.frequency === "kwartaal") {
          if ([3, 6, 9, 12].includes(m)) {
            inkomen += netWd / 4;
            posten.push("winstdeling");
          }
        } else if (m === clamp(+y.wd.payoutMonth, 1, 12)) {
          inkomen += netWd;
          posten.push("winstdeling");
        }
      }

      /* losse bonussen: netto na bijzonder tarief, in de gekozen maand */
      for (const b of y.bonussen || []) {
        const bedrag = bonusBedragInMaand(b, m);
        if (bedrag > 0) {
          inkomen += bedrag * (1 - cy.bijzonderTarief);
          if (!posten.includes("bonus")) posten.push("bonus");
        }
      }

      /* vakantiegeld in mei over het jaar ervoor */
      if (m === 5 && y.job.vakantiegeldTiming === "may" && vorig) {
        const opgebouwd = vorig.vakantiegeldOpgebouwd;
        if (opgebouwd > 0) {
          inkomen += opgebouwd * (1 - cy.bijzonderTarief);
          posten.push("vakantiegeld");
        }
      }

      /* aanslag over het vorige jaar, in maart */
      if (m === 3 && vorig) {
        inkomen += vorig.saldo;
        posten.push(vorig.saldo >= 0 ? "teruggaaf" : "aanslag");
      }

      const uitgaven = cy.lastenMaand + duoMaand;
      const netto = inkomen - uitgaven;
      saldoLopend += netto;
      ledger.push({ jaar: jaarNum, m, inkomen, uitgaven, netto, saldo: saldoLopend, posten });
    }
  });

  /* "Ruimte per maand" is het gemiddelde over 2027 — het eerste volledige
     jaar loondienst zonder de gebroken-jaar-ruis van 2026. */
  const jaar2027 = ledger.filter((r) => r.jaar === 2027);
  const spaarruimte = jaar2027.length ? jaar2027.reduce((a, b) => a + b.netto, 0) / jaar2027.length : 0;
  const eindSaldo = ledger[ledger.length - 1]?.saldo ?? 0;

  return { potTotaal, potDoel, ledger, spaarruimte, eindSaldo };
}
