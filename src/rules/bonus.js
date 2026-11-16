import { clamp } from "../engine/format.js";

/* ============================================================
   LOSSE BONUSSEN

   Een bonus is eenmalig (alleen in `month`) of loopt maandelijks door
   (`recurring`): dan komt `amount` elke maand binnen van `month` t/m
   `endMonth` (standaard december). Belasting en kasstroom lezen
   allebei hier, zodat ze nooit uit elkaar lopen. Wijzig hier wanneer
   een bonus uitbetaald wordt.
   ============================================================ */
export const bonusStart = (b) => clamp(Math.round(+b.month) || 1, 1, 12);
export const bonusEind = (b) => clamp(Math.round(+b.endMonth) || 12, bonusStart(b), 12);

export const bonusBedragInMaand = (b, m) => {
  const bedrag = +b.amount || 0;
  if (bedrag <= 0) return 0;
  if (!b.recurring) return m === bonusStart(b) ? bedrag : 0;
  return m >= bonusStart(b) && m <= bonusEind(b) ? bedrag : 0;
};

export const bonusAantalMaanden = (b) => (b.recurring ? bonusEind(b) - bonusStart(b) + 1 : 1);
export const bonusJaarTotaal = (b) => (+b.amount || 0) * bonusAantalMaanden(b);
