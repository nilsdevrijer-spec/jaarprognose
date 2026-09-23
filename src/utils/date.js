/* ============================================================
   HUIDIGE DATUM

   Eén plek die weet welk jaar en welke maand "nu" is. De kasstroom
   gebruikt dit om pas bij de huidige maand te beginnen (in plaats
   van bij januari) en om te weten hoeveel maanden van het lopende
   jaar nog open staan voor de zzp-prognose. Een `now` kan expliciet
   meegegeven worden — nodig voor reproduceerbare tests, anders is
   de systeemklok de bron.
   ============================================================ */
export function vandaag(now = new Date()) {
  return { jaar: now.getFullYear(), maand: now.getMonth() + 1 };
}
