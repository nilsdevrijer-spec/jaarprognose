import { overdrachtsbelastingTarief } from "../rules/overdrachtsbelasting.js";

/* ============================================================
   HYPOTHEEK — leencapaciteit

   Getoetst op 2027, het eerste volle jaar loondienst. Combineert
   eigen inkomen, eventueel partnerinkomen en de doorwerking van de
   studieschuld tot een maximale hypotheek en het eigen geld dat
   nodig is bij de beoogde koopprijs. Heb je een echte offerte, dan
   telt die (huis.actualOffer) mee in plaats van de berekende
   indicatie voor "eigen geld nodig" en het spaardoel. Wijzig hier
   hoe de leencapaciteit wordt berekend.

   Partnerspaargeld (huis.partnerSavings/partnerSavingsPerMonth) telt
   alleen mee in het huis-spaardoel hieronder — dat raakt uitsluitend
   de uitkomst van dit bestand (het tabblad Huis kopen is verwijderd; de uitkomst voedt nu alleen
   de doorwerking op het tabblad Studieschuld).
   De gedeelde kasstroom in cashflow.js (Sparen, Overzicht) blijft
   alleen die van jezelf; die wordt hier niet aangepast.
   ============================================================ */
export function computeMortgage(s, perYear, duoMaand, ledger, potTotaal) {
  const j27 = s.years["2027"].job;
  const c27 = perYear["2027"];
  const jouwToets = +j27.gross * 12 * (1 + +j27.vakantiegeldPct / 100) + (j27.dertiende ? +j27.gross : 0);
  const zzpMee = (c27.winst * +s.huis.countZzp) / 100;
  const partnerToets = s.huis.partnerEnabled ? +s.huis.partnerIncome * (s.huis.partnerVakantiegeld ? 1.08 : 1) : 0;
  const toetsInkomen = jouwToets + zzpMee + partnerToets;

  const hr = +s.huis.mortgageRate / 100 / 12;
  const annFactor = hr === 0 ? 1 / 360 : hr / (1 - Math.pow(1 + hr, -360));
  const schuldLast = duoMaand + (s.huis.partnerEnabled ? +s.huis.partnerDuo || 0 : 0);
  const maxWoonlast = (toetsInkomen * (+s.huis.lastPct / 100)) / 12;
  const maxHypotheek = Math.max(0, maxWoonlast - schuldLast) / annFactor;
  const maxHypotheekZonderDuo = maxWoonlast / annFactor;
  const duoKost = maxHypotheekZonderDuo - maxHypotheek;
  const soloToets = jouwToets + zzpMee;
  const maxHypotheekSolo = Math.max(0, (soloToets * (+s.huis.lastPct / 100)) / 12 - duoMaand) / annFactor;
  const partnerWinst = maxHypotheek - maxHypotheekSolo;

  const obPct = overdrachtsbelastingTarief(s.huis.overdrachtsbelasting);
  const kostenKoper = +s.huis.price * (+s.huis.kostenKoperPct / 100 + obPct);

  /* een echte offerte is leidend voor "wat heb ik nodig", de berekende
     indicatie hierboven blijft staan als referentie */
  const offerteIngevuld = +s.huis.actualOffer > 0;
  const hypotheekVoorAankoop = offerteIngevuld ? +s.huis.actualOffer : maxHypotheek;

  const eigenGeldNodig = Math.max(0, +s.huis.price - hypotheekVoorAankoop) + kostenKoper;

  /* Spaardoel: jouw eigen kasstroom (ledger) plus, als de partner
     meetelt, haar/zijn huidige spaargeld en een indicatief bedrag per
     maand — geen prognose zoals bij je eigen kasstroom, gewoon een
     vast maandbedrag dat wordt opgeteld. */
  const partnerSavingsNu = s.huis.partnerEnabled ? +s.huis.partnerSavings || 0 : 0;
  const partnerSavingsPerMonth = s.huis.partnerEnabled ? +s.huis.partnerSavingsPerMonth || 0 : 0;
  const samenSpaargeldNu = potTotaal + partnerSavingsNu;
  const samenLedger = ledger.map((row, i) => ({
    jaar: row.jaar,
    m: row.m,
    saldo: row.saldo + partnerSavingsNu + partnerSavingsPerMonth * (i + 1),
  }));
  const samenEindSaldo = samenLedger[samenLedger.length - 1]?.saldo ?? samenSpaargeldNu;

  const maandenTotDoel = samenLedger.find((row) => row.saldo >= eigenGeldNodig) || null;
  const maandelijkseHypotheeklast = maxHypotheek * annFactor;

  return {
    toetsInkomen, jouwToets, partnerToets, zzpMee, maxWoonlast,
    maxHypotheek, maxHypotheekZonderDuo, maxHypotheekSolo, partnerWinst,
    duoKost, schuldLast, kostenKoper, offerteIngevuld, hypotheekVoorAankoop,
    eigenGeldNodig, maandelijkseHypotheeklast, maandenTotDoel,
    samenSpaargeldNu, samenEindSaldo,
  };
}
