# Jaarprognose — projectinstructies

Een prognosemodel voor de Nederlandse inkomstenbelasting bij een gebroken jaar:
zzp januari–september 2026, zzp + loondienst vanaf 1 oktober 2026, vol jaar
loondienst in 2027 en 2028. Nederlandstalige UI.

## De belangrijkste regel

**Verzin nooit een fiscaal getal.** Elk tarief, elke schijfgrens, elk
kortingsbedrag en elk afbouwpercentage in `src/engine/params.js` is tegen de
bron gecontroleerd. Moet er iets wijzigen: zoek het op bij Rijksoverheid, de
Belastingdienst of het Belastingplan, en zet de bron in het commentaar. Een
plausibel ogend getal uit het geheugen is hier erger dan geen getal, want de
uitkomst blijft er correct uitzien.

Dit geldt extra voor 2027 en 2028: hun Belastingplan is bij het bouwen nog niet
gepubliceerd (Prinsjesdag valt telkens in september van het jaar ervoor). Tot
die tijd staan de 2026-waarden als plaatshouder met `verified: false`. Er is
bewust geen waarschuwingsbalk meer in de UI — de vlag wordt alleen nog getoond
als rustige, niet-alarmerende notitie op het tabblad Parameters. Zet `verified`
pas op `true` als de echte cijfers erin staan.

## Voor je iets aanraakt

```bash
npm install
npm test        # alle controles; moet groen zijn vóór en ná je wijziging
npm run dev     # http://localhost:5173
```

`npm test` bevat de volledig doorgerekende situatie voor 2026 met de hand
geverifieerd. Als die ijkpunten omvallen, is de rekenkern stuk — niet de test:

| grootheid | waarde |
|---|---|
| box 1-inkomen | € 29.588,34 |
| algemene heffingskorting | € 3.115,00 |
| arbeidskorting (over € 31.837,88 arbeidsinkomen) | € 5.416,86 |
| verschuldigde inkomstenbelasting | € 2.045,97 |
| al ingehouden | € 3.535,02 |
| teruggaaf | € 1.489,05 |

## Structuur

```
src/engine/         parameters, primitieven en de rekenkern-orchestrator
  params.js         fiscale parameters per jaar (YEARS) + box1Tax/ahk/ak/netTax/marginal
  duo.js            studieschuld: annuïteit, inverse, meerdere leningdelen
  compute.js        compute() — voegt tax/cashflow/mortgage samen tot één object
  defaults.js       startwaarden (de werkelijke cijfers t/m 20 juli 2026)
  format.js         eur(), pct(), MONTHS, clamp()
src/calculations/   de losse berekeningen, één bestand per onderwerp
  tax.js            computeYear() — aanslag per belastingjaar
  cashflow.js        ledger vanaf de huidige maand tot eind laatste modeljaar
  mortgage.js        leencapaciteit en eigen geld nodig
src/rules/          business rules — WAT is toegestaan, niet de som zelf
  hydrateState.js    hoe opgeslagen invoer terugvouwt op de huidige structuur
  overdrachtsbelasting.js  tarief per categorie
src/hooks/           React state-orkestratie
  usePersistedState.js  laden/opslaan via de opslag-shim, gedebouncet
src/utils/           generieke helpers zonder domeinkennis
  date.js            vandaag() — huidig jaar/maand, overschrijfbaar voor tests
src/ui/              herbruikbare presentatie: primitives, YearStrip, Ladder
src/tabs/            één bestand per tabblad
src/lib/             storage-shim (window.storage in artifacts, localStorage lokaal)
src/App.jsx          rendering en wiring — geen rekenwerk, geen opslaglogica
src/styles.js        alle CSS als string
test/                node:test
scripts/             build-artifact.mjs
```

De rekenkern kent React niet en React kent de rekenkern niet. Houd dat zo:
alle rekenwerk hoort in `src/engine/` of `src/calculations/`, met een test
ernaast. Een nieuw belastingjaar toevoegen (zoals 2028) is één regel in
`YEARS` (params.js) plus een `years`-entry in defaults.js — de rest van de
app (jaarschakelaar, kasstroom, jaar-overzetten) leest die lijst generiek uit.

## Domeinregels die makkelijk misgaan

**Studieschuld.** Restschuld en rente zijn feiten; daarna is er precies één
vrijheidsgraad — hoe snel je aflost. Looptijd, maandbedrag en totaal zijn drie
vensters op diezelfde keuze en moeten altijd consistent zijn. De oorspronkelijke
bug was `totaal = maandbedrag × oorspronkelijke looptijd`, waardoor sneller
aflossen het totaal liet stijgen. Er is een regressietest voor; verwijder die
niet.

Leningdelen hebben elk hun eigen rente en looptijd en worden apart doorgerekend.
Voeg ze nooit samen tot één gemiddelde rente — er is een test die aantoont dat
dat een merkbaar ander antwoord geeft.

Waar een extra aflossing het meeste oplevert is een rekensom, geen vuistregel.
"Hoogste rente eerst" klopt alleen bij gelijke looptijden; een deel met lagere
rente maar veel langere looptijd kan meer rente uitsparen. `solveDuo` probeert
alle delen en kiest op berekende besparing.

**Gebroken jaar.** De werkgever houdt loonheffing in via de witte tabel, die
doet alsof je het hele jaar salaris krijgt. Bij drie maanden loondienst wordt er
daardoor te veel ingehouden — dat is de bron van de teruggaaf. Zzp-winst kent
geen voorheffing en eet een deel van dat overschot op.

**Arbeidskorting en vakantiegeld.** De arbeidskorting rekent over het
arbeidsinkomen (loon + winst vóór mkb-winstvrijstelling), niet over box 1.
Vakantiegeld "in mei" is belast in het jaar van uitbetaling: de opbouw van
jaar N telt mee in box 1 van N+1.

**Winstdeling.** 2026, 2027 en 2028 hebben eigen invoer; de situaties zijn niet
vergelijkbaar (drie maanden naar rato versus een vol jaar). Uitbetaling kan
jaarlijks of per kwartaal. Op de winstdeling geldt het bijzonder tarief — een
voorschot, geen eindafrekening.

**Vaste lasten** zijn gesplitst in gedeeld en persoonlijk. Alleen jouw aandeel
in de gedeelde posten telt mee in je eigen kasstroom.

**Kasstroom begint bij nu, niet bij januari.** `computeCashflow` (via
`utils/date.js`) vraagt de systeemklok en laat de ledger pas bij de huidige
maand beginnen. Maanden ervoor zijn al verwerkt in het spaarsaldo dat de
gebruiker zelf invult (`potjes`); ze nogmaals meetellen zou dubbel tellen. Om
diezelfde reden gebruikt het lopende jaar vanaf nu alleen de prognosecijfers,
niet het gerealiseerde bedrag — dat laatste zit al in het huidige spaarsaldo.
Tests geven `now` expliciet mee aan `compute()`/`computeCashflow()` voor
reproduceerbare uitkomsten; laat dat zo, anders schuift de test mee met de
kalender.

**Hypotheek.** De berekening is een indicatie op basis van een
woonlastpercentage, niet de echte Nibud-financieringslasttabellen. Twee inkomens
worden opgeteld, terwijl geldverstrekkers het laagste inkomen vaak maar deels
meetellen. De UI zegt dat er expliciet bij; laat die waarschuwing staan. Heeft
de gebruiker een echte offerte (`huis.actualOffer`), dan is dat bedrag leidend
voor "eigen geld nodig" in het Aankoop-blok — de Nibud-indicatie in het
Leencapaciteit-blok blijft daarnaast gewoon zichtbaar als referentie.

## Toon

Geen belastingadvies. De app rekent en legt uit; ze beslist niet en adviseert
niet over wat iemand met zijn geld moet doen. Waar de uitkomst afhangt van een
aanname (contract, draagkrachttoets, acceptatiebeleid), staat dat er in de UI
bij. Haal die kanttekeningen niet weg om het schermbeeld op te ruimen — ze zijn
onderdeel van de correctheid.

De cijferpresentatie is bewust giro-achtig: dunne lijnen, cijfers altijd
uitgelijnd op de komma. Lettertype is Geist Sans overal, ook voor bedragen —
`font-feature-settings: "tnum" 1, "lnum" 1` houdt de kolommen uitgelijnd
zonder er een apart monospace-lettertype voor nodig te hebben. Geist Mono is
gereserveerd voor de kleine hoofdletter-kickers en veldlabels (`.kicker`,
`.field-l`, `.stat-l`, de maandenstrip). Kleur: indigo (`--accent`) als
hoofdaccent, violet (`--accent2`) en sky (`--info`) als aanvullende accenten,
groen/rood (`--good`/`--flag`) uitsluitend voor goed/waarschuwing — nooit
decoratief hergebruikt.

## Naar een artifact

```bash
npm run artifact   # -> dist/jaarprognose.jsx, één bestand, alleen react extern
```

Draai `npm test` vóór het genereren. Bewerk `dist/` nooit met de hand.

## Nog open

- Btw-reservering ontbreekt, terwijl er per kwartaal wel afgedragen wordt.
- Zzp-inkomsten staan gelijkmatig over de maanden; in werkelijkheid met pieken.
- Fiscale gevolgen van staken van de onderneming zitten er niet in.
- Of de winstdeling werkelijk naar rato gaat, staat of valt met het contract.
