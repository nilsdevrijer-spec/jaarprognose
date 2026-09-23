/* ============================================================
   OVERDRACHTSBELASTING

   Het tarief hangt af van de gekozen categorie: startersvrijstelling
   (0%), eigen woning (2%) of belegging/overig (10,6%, ook de
   uitwijk voor een onbekende categorie). Wijzig hier het tarief per
   categorie als de wet verandert.
   ============================================================ */
const TARIEVEN = {
  starter: 0,
  eigen: 0.02,
  belegging: 0.106,
};

export function overdrachtsbelastingTarief(categorie) {
  return TARIEVEN[categorie] ?? TARIEVEN.belegging;
}
