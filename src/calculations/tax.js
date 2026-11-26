import { box1Tax, ahk, ak, marginal } from "../engine/params.js";
import { clamp } from "../engine/format.js";
import { bonusJaarTotaal } from "../rules/bonus.js";

/* ============================================================
   INKOMSTENBELASTING — één belastingjaar

   Van omzet/loon naar verschuldigde belasting: zzp-winst, loondienst
   met voorheffing, en de aanslag zelf. Wijzig hier de
   belastingberekening zelf. Voor kasstroom of hypotheek: zie
   cashflow.js en mortgage.js.
   ============================================================ */
const startMaand = (job) => clamp(+job.startMonth, 1, 13);
const eindMaand = (job) => clamp(+job.endMonth || 12, 1, 12);
const maandenInDienst = (job) => {
  const start = startMaand(job);
  const eind = eindMaand(job);
  return job.active && start <= 12 && eind >= start ? eind - start + 1 : 0;
};

export function computeYear(s, yearKey) {
  const y = s.years[yearKey];
  const P = s.params[yearKey];

  /* --- ZZP --- */
  const omzet = +y.zzp.realisedRevenue + +y.zzp.forecastRevenue;
  const kosten = +y.zzp.realisedCosts + +y.zzp.forecastCosts;
  const uren = +y.zzp.realisedHours + +y.zzp.forecastHours;
  const winst = omzet - kosten;
  const uurtarief = uren > 0 ? omzet / uren : 0;

  const naAftrek = Math.max(0, winst);
  const mkb = naAftrek * P.mkbVrijstelling;
  const belastbareWinst = naAftrek - mkb;

  /* --- Loondienst --- */
  const start = startMaand(y.job);
  const eind = eindMaand(y.job);
  const maanden = maandenInDienst(y.job);
  const basisloon = +y.job.gross * maanden;
  const vakantiegeldOpgebouwd = basisloon * (+y.job.vakantiegeldPct / 100);
  const vakantiegeldInJaar = y.job.vakantiegeldTiming === "monthly" ? vakantiegeldOpgebouwd : 0;
  const dertiende = y.job.dertiende ? (+y.job.gross * maanden) / 12 : 0;

  /* --- Winstdeling: eigen invoer per jaar --- */
  const wdVol = y.wd.enabled ? (+y.wd.pct / 100) * +y.wd.companyProfit : 0;
  const wdMaanden = y.wd.proRata ? clamp(+y.wd.monthsCounted, 0, 12) : 12;
  const wdBruto = y.wd.enabled ? (wdVol * wdMaanden) / 12 : 0;
  const wdInJaar = wdBruto;

  /* --- Losse bonussen: bruto, bijzonder loon zoals de winstdeling --- */
  const bonusTotaal = (y.bonussen || []).reduce((a, b) => a + bonusJaarTotaal(b), 0);

  /* --- Vakantiegeld "in mei": opgebouwd vorig jaar, uitbetaald en dus
     belast in dit jaar. De instelling van het opbouwjaar telt. --- */
  const vorig = s.years[String(+yearKey - 1)];
  const vakantiegeldVorigJaar =
    vorig && vorig.job.vakantiegeldTiming === "may"
      ? +vorig.job.gross * maandenInDienst(vorig.job) * (+vorig.job.vakantiegeldPct / 100)
      : 0;

  const bijzonderLoon = dertiende + wdInJaar + bonusTotaal + vakantiegeldVorigJaar;
  const loon = basisloon + vakantiegeldInJaar + bijzonderLoon;

  /* --- Aanslag --- */
  const box1 = belastbareWinst + loon;
  const heffing = box1Tax(box1, P);
  const AHK = ahk(box1, P);
  const arbeidsinkomen = naAftrek + loon; // winst vóór mkb-vrijstelling + loon
  const AK = ak(arbeidsinkomen, P);
  const verschuldigd = Math.max(0, heffing - AHK - AK);
  const effectief = box1 > 0 ? verschuldigd / box1 : 0;
  const marginaal = marginal(box1, P, 100, arbeidsinkomen);

  /* --- Voorheffing via de loonstrook --- */
  const jaarloonAanname =
    y.job.whMethod === "annualised"
      ? +y.job.gross * 12 * (y.job.vakantiegeldTiming === "monthly" ? 1 + +y.job.vakantiegeldPct / 100 : 1)
      : basisloon + vakantiegeldInJaar;
  const whJaar =
    box1Tax(jaarloonAanname, P) - (y.job.loonheffingskorting ? ahk(jaarloonAanname, P) + ak(jaarloonAanname, P) : 0);
  const whMaand = y.job.whMethod === "annualised" ? whJaar / 12 : maanden > 0 ? whJaar / maanden : 0;
  const inhoudingLoon = whMaand * maanden;
  const bijzonderTarief = maanden > 0 ? marginal(jaarloonAanname, P) : 0;
  const inhoudingBijzonder = bijzonderLoon * bijzonderTarief;
  const ingehouden = inhoudingLoon + inhoudingBijzonder + +y.job.voorlopigeAanslag;
  /* op centen afgerond, anders leest een afrondingsrestje als "bijbetalen" */
  const saldo = Math.round((ingehouden - verschuldigd) * 100) / 100 || 0; // + = terug, − = bijbetalen
  /* maandelijks vakantiegeld komt ook elke maand binnen (de loonheffing
     erover zit al in whMaand) */
  const brutoPerMaand = maanden > 0 ? (basisloon + vakantiegeldInJaar) / maanden : 0;
  /* inhoudingen die geen belasting zijn (bv. premie WGA-Whk): ze gaan van
     je netto af en veranderen de aanslag niet */
  const nettoInhouding = maanden > 0 ? +y.job.nettoInhouding || 0 : 0;
  const nettoLoonMaand = maanden > 0 ? brutoPerMaand - whMaand - nettoInhouding : 0;
  /* wat je echt overhoudt: de mkb-winstvrijstelling verlaagt alleen de
     grondslag, dat geld heb je wél verdiend */
  const nettoInkomen = winst + loon - verschuldigd - nettoInhouding * maanden;

  /* --- Vaste lasten: gedeeld vs persoonlijk --- */
  const share = clamp(+s.lastenShare, 0, 100) / 100;
  const lastenGedeeld = y.lasten.reduce((a, b) => a + (b.shared ? +b.amount || 0 : 0), 0);
  const lastenPersoonlijk = y.lasten.reduce((a, b) => a + (!b.shared ? +b.amount || 0 : 0), 0);
  const lastenJouwDeelGedeeld = lastenGedeeld * share;
  const lastenMaand = lastenPersoonlijk + lastenJouwDeelGedeeld;
  const lastenHuishouden = lastenGedeeld + lastenPersoonlijk;

  /* --- Drempels --- */
  const drempelRuimte = P.ahkStart - box1;
  const bracketRuimte = P.brackets[0].upto - box1;

  return {
    jaar: yearKey, P,
    omzet, kosten, winst, uren, uurtarief, mkb, belastbareWinst,
    maanden, start, eind, basisloon, vakantiegeldOpgebouwd, vakantiegeldInJaar, dertiende,
    wdVol, wdMaanden, wdBruto, wdInJaar, bonusTotaal, vakantiegeldVorigJaar, bijzonderLoon, loon,
    box1, arbeidsinkomen, heffing, AHK, AK, verschuldigd, effectief, marginaal,
    jaarloonAanname, whMaand, inhoudingLoon, bijzonderTarief, inhoudingBijzonder, ingehouden, saldo,
    brutoPerMaand, nettoInhouding, nettoLoonMaand, nettoInkomen, lastenGedeeld, lastenPersoonlijk, lastenJouwDeelGedeeld, lastenMaand, lastenHuishouden,
    drempelRuimte, bracketRuimte,
  };
}
