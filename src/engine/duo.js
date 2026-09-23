/* ============================================================
   STUDIESCHULD

   Een DUO-schuld kan uit meerdere leningdelen bestaan met elk een
   eigen rentepercentage en looptijd — bijvoorbeeld twee leningdelen
   die allebei een looptijd van maximaal 35 jaar kennen. Die delen
   zijn aparte overeenkomsten: DUO incasseert per deel een
   eigen termijnbedrag. Ze mogen dus niet op één hoop met één
   gemiddelde rente, want dan klopt noch het maandbedrag noch de
   rente-optelsom.

   Per deel geldt: restschuld en rente zijn feiten, en daarna is er
   precies één vrijheidsgraad — hoe snel je aflost. Looptijd,
   maandbedrag en totaal zijn drie vensters op diezelfde keuze.
   Welke van de drie je vastzet bepaalt `driver`; de andere twee
   volgen daaruit.
   ============================================================ */

export const MAX_MONTHS = 600; // 50 jaar; ruim boven elke DUO-regeling

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Annuïteit: maandbedrag dat een schuld B tegen maandrente r in n termijnen aflost. */
export const payFor = (B, r, n) => (r === 0 ? B / n : (B * r) / (1 - Math.pow(1 + r, -n)));

/** Inverse: aantal termijnen dat nodig is bij een gegeven maandbedrag M. */
export const monthsFor = (B, r, M) => {
  if (M <= 0) return Infinity;
  if (r === 0) return B / M;
  if (M <= B * r) return Infinity; // dekt de rente niet eens: de schuld groeit
  return -Math.log(1 - (B * r) / M) / Math.log(1 + r);
};

/**
 * Los één leningdeel op.
 * @param {{balance:number, rate:number, driver:'jaren'|'maand'|'totaal',
 *          years:number, monthly:number, total:number}} part
 * @param {number} extra  extra aflossing per maand bovenop de annuïteit
 */
export function solvePart(part, extra = 0) {
  const B = +part.balance || 0;
  const r = (+part.rate || 0) / 100 / 12;
  const base = {
    id: part.id,
    label: part.label,
    balance: B,
    rate: +part.rate || 0,
    ok: true,
    empty: B <= 0,
    months: 0,
    monthly: 0,
    total: 0,
    interest: 0,
    minPay: 0,
    extra: 0,
    interestSaved: 0,
    monthsSaved: 0,
  };
  if (B <= 0) return base;

  const minPay = B * r;
  let months, monthly;

  if (part.driver === "maand") {
    monthly = +part.monthly || 0;
    months = monthsFor(B, r, monthly);
    if (!isFinite(months)) {
      return { ...base, ok: false, reason: "telaag", minPay, monthly, months: Infinity, total: Infinity, interest: Infinity };
    }
    months = Math.min(months, MAX_MONTHS);
  } else if (part.driver === "totaal") {
    const T = +part.total || 0;
    if (T <= B) return { ...base, ok: false, reason: "tekleintotaal", minPay, minTotal: B, total: T };
    // total(n) = payFor(n) * n is monotoon stijgend in n, dus bisectie is veilig
    let lo = 0.5, hi = MAX_MONTHS;
    if (payFor(B, r, hi) * hi <= T) {
      months = hi;
    } else {
      for (let i = 0; i < 90; i++) {
        const mid = (lo + hi) / 2;
        if (payFor(B, r, mid) * mid < T) lo = mid;
        else hi = mid;
      }
      months = (lo + hi) / 2;
    }
    monthly = payFor(B, r, months);
  } else {
    months = clamp((+part.years || 0) * 12, 1, MAX_MONTHS);
    monthly = payFor(B, r, months);
  }

  const total = monthly * months;
  const out = { ...base, months, monthly, total, interest: Math.max(0, total - B), minPay };

  // extra aflossing bovenop: zelfde deel, hoger maandbedrag, kortere looptijd
  if (extra > 0) {
    const m2 = monthly + extra;
    let months2 = monthsFor(B, r, m2);
    if (isFinite(months2)) {
      months2 = Math.min(months2, MAX_MONTHS);
      const total2 = m2 * months2;
      out.extra = extra;
      out.monthlyMetExtra = m2;
      out.monthsMetExtra = months2;
      out.totalMetExtra = total2;
      out.interestSaved = Math.max(0, out.interest - Math.max(0, total2 - B));
      out.monthsSaved = Math.max(0, months - months2);
    }
  }
  return out;
}

/**
 * Los de hele schuld op: alle delen, plus een eventuele extra aflossing.
 *
 * Waar de extra aflossing naartoe moet is een rekensom, geen vuistregel.
 * "Hoogste rente eerst" klopt alleen bij gelijke looptijden; loopt een
 * deel met lagere rente veel langer door, dan spaart een euro daar meer
 * rente uit. Bij extraTarget "auto" proberen we daarom elk deel en kiezen
 * we het deel dat feitelijk het meeste bespaart.
 */
export function solveDuo(duo) {
  const parts = (duo?.parts || []).filter(Boolean);
  const extra = Math.max(0, +duo?.extra || 0);
  const withBalance = parts.filter((p) => (+p.balance || 0) > 0);

  let targetId = duo?.extraTarget ?? "auto";
  const isAuto = targetId === "auto" || !withBalance.some((p) => p.id === targetId);

  if (isAuto) {
    if (!withBalance.length) targetId = null;
    else if (extra <= 0) {
      // niets te verdelen: neem de hoogste rente als voorlopige aanwijzing
      targetId = withBalance.reduce((a, b) => ((+b.rate || 0) > (+a.rate || 0) ? b : a)).id;
    } else {
      let best = null;
      for (const p of withBalance) {
        const saved = solvePart(p, extra).interestSaved;
        if (!best || saved > best.saved) best = { id: p.id, saved };
      }
      targetId = best.id;
    }
  }

  const solved = parts.map((p) => solvePart(p, p.id === targetId ? extra : 0));

  /* Wat de andere verdelingen zouden opleveren — puur informatief. */
  const alternatieven = withBalance.map((p) => ({
    id: p.id,
    label: p.label,
    rate: +p.rate || 0,
    interestSaved: extra > 0 ? solvePart(p, extra).interestSaved : 0,
  }));

  const okAll = solved.every((p) => p.ok);
  const balance = solved.reduce((a, p) => a + p.balance, 0);
  const monthlyBase = solved.reduce((a, p) => a + (isFinite(p.monthly) ? p.monthly : 0), 0);
  const monthly = monthlyBase + (targetId ? extra : 0);
  const total = solved.reduce((a, p) => {
    const t = p.totalMetExtra ?? p.total;
    return a + (isFinite(t) ? t : 0);
  }, 0);
  const interest = Math.max(0, total - balance);
  const months = solved.reduce((a, p) => {
    const m = p.monthsMetExtra ?? p.months;
    return Math.max(a, isFinite(m) ? m : 0);
  }, 0);
  const interestSaved = solved.reduce((a, p) => a + p.interestSaved, 0);
  const minPay = solved.reduce((a, p) => a + (p.minPay || 0), 0);

  // gewogen gemiddelde rente — alleen om te tonen, nooit om mee te rekenen
  const avgRate = balance > 0 ? solved.reduce((a, p) => a + p.rate * p.balance, 0) / balance : 0;

  return {
    ok: okAll,
    parts: solved,
    alternatieven,
    targetId,
    autoGekozen: isAuto,
    extra,
    balance,
    monthly,
    monthlyBase,
    total,
    interest,
    months,
    years: months / 12,
    interestSaved,
    minPay,
    avgRate,
    empty: balance <= 0,
  };
}

/** Oud formaat (één schuld, één rente) naar het nieuwe delen-model. */
export function migrateDuo(old) {
  if (!old) return null;
  if (Array.isArray(old.parts)) return old;
  return {
    parts: [
      {
        id: 1,
        label: "Studieschuld",
        balance: +old.balance || 0,
        rate: +old.rate || 0,
        driver: old.driver || "jaren",
        years: +old.years || 35,
        monthly: +old.monthly || 0,
        total: +old.total || 0,
      },
    ],
    extra: 0,
    extraTarget: "auto",
  };
}
