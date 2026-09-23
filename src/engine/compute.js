import { YEARS } from "./params.js";
import { solveDuo } from "./duo.js";
import { computeYear } from "../calculations/tax.js";
import { computeCashflow } from "../calculations/cashflow.js";
import { computeMortgage } from "../calculations/mortgage.js";

/* ============================================================
   REKENKERN — combineert beide belastingjaren met studieschuld,
   kasstroom en hypotheek tot het object waar de hele UI op leest.

   De losse berekeningen staan in src/calculations/: tax.js voor de
   aanslag per jaar, cashflow.js voor de ledger vanaf nu, mortgage.js
   voor de leencapaciteit. Hier worden ze alleen samengevoegd.

   `now` bepaalt waar de kasstroom begint; standaard de systeemklok,
   expliciet meegeven voor reproduceerbare tests.
   ============================================================ */
export function compute(s, now = new Date()) {
  const perYear = {};
  for (const k of YEARS) perYear[k] = computeYear(s, k);

  /* --- Studieschuld (alle leningdelen samen) --- */
  const duo = solveDuo(s.duo);
  const duoMaand = duo.ok && isFinite(duo.monthly) ? duo.monthly : 0;
  const duoTotaal = duo.ok && isFinite(duo.total) ? duo.total : 0;
  const duoRente = duo.ok && isFinite(duo.interest) ? duo.interest : 0;
  const duoJaren = duo.ok && isFinite(duo.years) ? duo.years : 0;

  const { potTotaal, potDoel, ledger, spaarruimte, eindSaldo } = computeCashflow(s, perYear, duoMaand, now);
  const mortgage = computeMortgage(s, perYear, duoMaand, ledger, potTotaal);

  return {
    ...perYear[s.activeYear],
    perYear,
    duo, duoMaand, duoTotaal, duoRente, duoJaren,
    potTotaal, potDoel,
    ledger, spaarruimte, eindSaldo,
    ...mortgage,
  };
}
