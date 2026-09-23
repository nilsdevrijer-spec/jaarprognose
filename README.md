# Jaarprognose 2026–2028

Prognose van de inkomstenbelasting bij een gebroken jaar: zzp januari–september
2026, zzp naast loondienst vanaf 1 oktober 2026, een vol jaar loondienst in 2027
en 2028. Rekent daarnaast studieschuld, vaste lasten, spaarontwikkeling en
leencapaciteit door.

## Starten

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # rekenkern controleren
npm run artifact # één .jsx voor een Claude-artifact
```

## Wat het doet

- **Belasting per jaar.** Box 1 uit zzp-winst en loon, met mkb-winstvrijstelling,
  algemene heffingskorting en arbeidskorting. Zet af tegen wat er via de
  loonstrook al is ingehouden, zodat je teruggaaf of bijbetaling ziet.
- **Marginale ladder.** Wat de vólgende euro kost, niet wat je gemiddeld betaalt.
  De sprongen in de curve zijn afbouwende heffingskortingen, geen schijven.
- **Studieschuld.** Meerdere leningdelen met elk een eigen rente en looptijd.
  Looptijd, maandbedrag en totaal zijn gekoppeld: versleep er één, de rest volgt.
  Rekent door wat extra aflossen bespaart en op welk deel dat het meeste oplevert.
- **Vaste lasten.** Gesplitst in gedeeld en persoonlijk, met instelbaar aandeel.
- **Sparen.** Losse potjes met doelbedrag, plus een kasstroom vanaf de huidige
  maand tot eind 2028, inclusief teruggaaf in maart en vakantiegeld in mei.
- **Huis kopen.** Indicatie van de leencapaciteit, met partnerinkomen en het
  effect van studieschuld. Heb je een echte offerte, dan kun je die invullen en
  telt die mee in plaats van de berekende indicatie.
- **Parameters.** Alle fiscale cijfers per jaar, bewerkbaar. 2027 en 2028 staan
  als plaatshouder tot hun Belastingplan verschijnt.

## Drie jaren

2026, 2027 en 2028 hebben elk hun eigen invoer voor zzp, loondienst,
winstdeling en vaste lasten, en hun eigen parameterset. Schakelen doe je
rechtsboven. De kasstroom gebruikt alle jaren tegelijk, vanaf de huidige maand.

## Waar het niet over gaat

Box 3, toeslagen, hypotheekrenteaftrek en fiscaal partnerschap in de
belastingberekening zitten er niet in. Dit is een prognosemodel, geen
belastingadvies.

Zie `CLAUDE.md` voor de projectinstructies en de regels rond fiscale cijfers.
