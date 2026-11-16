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
  const start = clamp(+y.job.startMonth, 1, 13);
  const eind = clamp(+y.job.endMonth || 12, 1, 12);
  const maanden = y.job.active && start <= 12 && eind >= start ? eind - start + 1 : 0;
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

  const bijzonderLoon = dertiende + wdInJaar + bonusTotaal;
  const loon = basisloon + vakantiegeldInJaar + bijzonderLoon;

  /* --- Aanslag --- */
  const box1 = belastbareWinst + loon;
  const heffing = box1Tax(box1, P);
  const AHK = ahk(box1, P);
  const AK = ak(box1, P);
  const verschuldigd = Math.max(0, heffing - AHK - AK);
  const effectief = box1 > 0 ? verschuldigd / box1 : 0;
  const marginaal = marginal(box1, P);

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
  const saldo = ingehouden - verschuldigd; // + = terug, − = bijbetalen
  const nettoLoonMaand = maanden > 0 ? +y.job.gross - whMaand : 0;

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
    wdVol, wdMaanden, wdBruto, wdInJaar, bonusTotaal, bijzonderLoon, loon,
    box1, heffing, AHK, AK, verschuldigd, effectief, marginaal,
    jaarloonAanname, whMaand, inhoudingLoon, bijzonderTarief, inhoudingBijzonder, ingehouden, saldo,
    nettoLoonMaand, lastenGedeeld, lastenPersoonlijk, lastenJouwDeelGedeeld, lastenMaand, lastenHuishouden,
    drempelRuimte, bracketRuimte,
  };
}
