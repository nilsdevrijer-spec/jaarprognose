import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { PARAMS, box1Tax, ahk, ak, marginal } from "../src/engine/params.js";
import { DEFAULTS } from "../src/engine/defaults.js";
import { compute } from "../src/engine/compute.js";
import { computeYear } from "../src/calculations/tax.js";
import { solvePart, solveDuo, migrateDuo, payFor, monthsFor } from "../src/engine/duo.js";
import { hydrateState } from "../src/rules/hydrateState.js";

const clone = (o) => JSON.parse(JSON.stringify(o));
const near = (a, b, tol, msg) =>
  assert.ok(Math.abs(a - b) <= tol, `${msg}: verwacht ${b}, kreeg ${a} (tolerantie ${tol})`);

/* ============================================================
   IJKPUNTEN — de doorgerekende situatie uit de handoff.
   Deze getallen zijn met de hand geverifieerd. Wijkt er iets af,
   dan is de rekenkern stuk, niet de test.
   ============================================================ */
describe("ijkpunten belastingjaar 2026", () => {
  const c = computeYear(DEFAULTS, "2026");

  test("zzp: omzet, winst en aftrek", () => {
    near(c.omzet, 19337.5, 0.01, "omzet");
    near(c.kosten, 1624.62, 0.01, "kosten");
    near(c.winst, 17712.88, 0.01, "winst uit onderneming");
    near(c.mkb, 2249.54, 0.01, "mkb-winstvrijstelling 12,7%");
    near(c.belastbareWinst, 15463.34, 0.01, "belastbare winst");
  });

  test("loondienst en winstdeling", () => {
    near(c.maanden, 3, 1e-9, "okt t/m dec");
    near(c.basisloon, 13500, 0.01, "3 × 4.500");
    near(c.wdBruto, 625, 0.01, "winstdeling 3/12 van 2.500");
    near(c.loon, 14125, 0.01, "loon totaal");
  });

  test("aanslag", () => {
    near(c.box1, 29588.34, 0.01, "box 1-inkomen");
    near(c.AHK, 3115, 0.01, "algemene heffingskorting volledig");
    near(c.arbeidsinkomen, 31837.88, 0.01, "winst vóór mkb-vrijstelling + loon");
    near(c.AK, 5416.86, 0.01, "arbeidskorting");
    near(c.verschuldigd, 2045.97, 0.01, "verschuldigde inkomstenbelasting");
    near(c.effectief, 0.0691, 0.0005, "effectieve druk");
  });

  test("voorheffing en teruggaaf", () => {
    near(c.whMaand, 1073.2, 0.01, "loonheffing per maand via witte tabel");
    near(c.bijzonderTarief, 0.5047, 0.0002, "bijzonder tarief");
    near(c.ingehouden, 3535.02, 0.02, "totaal ingehouden");
    near(c.saldo, 1489.05, 0.02, "teruggaaf");
  });
});

describe("fiscale tabellen 2026", () => {
  const P = PARAMS[2026];
  test("arbeidskorting knikpunten", () => {
    near(ak(11965, P), 996, 1, "eerste knik");
    near(ak(45592, P), 5685, 1, "maximum");
    near(ak(132920, P), 0, 1, "nul aan de bovenkant");
    near(ak(0, P), 0, 1e-9, "nul bij geen inkomen");
  });
  test("schijfgrenzen", () => {
    near(box1Tax(38883, P), 38883 * 0.3575, 0.01, "top schijf 1");
    near(box1Tax(78426, P) - box1Tax(38883, P), (78426 - 38883) * 0.3756, 0.01, "schijf 2 volledig");
  });
  test("schijf 3 (boven € 78.426) rekent door, ook na een JSON-rondje", () => {
    // REGRESSIE: de bovengrens van schijf 3 was ooit Infinity, en die
    // overleeft geen JSON.stringify/parse (wordt stilletjes null). Elke
    // clone en elke autosave naar localStorage gaat door JSON — dat mag
    // de belasting op inkomen boven schijf 2 niet op € 0 laten uitkomen.
    const doorJSON = JSON.parse(JSON.stringify(P));
    const boxInSchijf3 = 79267.5;
    const verwacht = box1Tax(38883, P) + (78426 - 38883) * 0.3756 + (boxInSchijf3 - 78426) * 0.495;
    near(box1Tax(boxInSchijf3, P), verwacht, 0.01, "schijf 3 telt mee op het origineel");
    near(box1Tax(boxInSchijf3, doorJSON), verwacht, 0.01, "en ook na een JSON-rondje, zoals bij het opslaan gebeurt");
  });
  test("algemene heffingskorting bouwt af vanaf de drempel", () => {
    near(ahk(29736, P), 3115, 0.01, "op de drempel nog volledig");
    near(ahk(39736, P), 3115 - 0.06398 * 10000, 0.01, "10k erboven");
  });
  test("marginaal tarief loopt op", () => {
    assert.ok(marginal(50000, P) > marginal(20000, P), "hoger inkomen, hoger marginaal tarief");
  });
});

describe("DEFAULTS.params overleeft het clonen", () => {
  test("hoog inkomen in elk jaar rekent nog steeds door in schijf 3", () => {
    // Dit is precies het pad dat de bug veroorzaakte: DEFAULTS.params wordt
    // bij het opstarten gebouwd via een clone van PARAMS.
    for (const y of ["2026", "2027", "2028"]) {
      const P = DEFAULTS.params[y];
      near(box1Tax(90000, P), box1Tax(78426, P) + (90000 - 78426) * 0.495, 0.01, `schijf 3 in ${y}`);
    }
  });

  test("hydrateState herstelt een eerder kapot opgeslagen schijfgrens", () => {
    // Simuleert wat er in localStorage kan staan van vóór de fix: de
    // bovengrens van schijf 3 als null (zoals JSON.stringify(Infinity)
    // altijd opleverde).
    const kapotOpgeslagen = clone(DEFAULTS);
    kapotOpgeslagen.params[2026].brackets[2].upto = null;
    const hersteld = hydrateState(kapotOpgeslagen);
    near(
      box1Tax(90000, hersteld.params[2026]),
      box1Tax(78426, hersteld.params[2026]) + (90000 - 78426) * 0.495,
      0.01,
      "schijf 3 rekent weer door na hydrateState"
    );
  });

  test("hydrateState werkt verouderde leningdeel-labels bij, maar laat eigen namen staan", () => {
    const opgeslagen = clone(DEFAULTS);
    opgeslagen.duo.parts = [
      { id: 1, label: "Studievoorschot", balance: 1000, rate: 2.56, driver: "jaren", years: 35, monthly: 0, total: 0 },
      { id: 2, label: "Oude regeling (SF)", balance: 500, rate: 2.85, driver: "jaren", years: 35, monthly: 0, total: 0 },
      { id: 3, label: "Studielening 1", balance: 0, rate: 2.56, driver: "jaren", years: 35, monthly: 0, total: 0 },
      { id: 4, label: "Mijn eigen naam", balance: 0, rate: 2.56, driver: "jaren", years: 35, monthly: 0, total: 0 },
    ];
    const hersteld = hydrateState(opgeslagen);
    assert.equal(hersteld.duo.parts[0].label, "Lening 1", "oude naam van het eerste deel wordt bijgewerkt");
    assert.equal(hersteld.duo.parts[1].label, "Lening 2", "oude naam van het tweede deel wordt bijgewerkt");
    assert.equal(hersteld.duo.parts[2].label, "Lening 1", "tussentijdse naam wordt ook bijgewerkt");
    assert.equal(hersteld.duo.parts[3].label, "Mijn eigen naam", "een zelfgekozen naam blijft ongemoeid");
  });
});

describe("parameters 2027 en 2028", () => {
  test("gemarkeerd als niet-geverifieerd", () => {
    assert.equal(PARAMS[2027].verified, false, "2027 mag niet als geverifieerd gelden");
    assert.equal(PARAMS[2028].verified, false, "2028 mag niet als geverifieerd gelden");
  });
});

/* ============================================================
   STUDIESCHULD
   ============================================================ */
describe("studieschuld: één leningdeel", () => {
  const part = { id: 1, balance: 25000, rate: 2.56, driver: "jaren", years: 35 };

  test("annuïteit en totaal hangen samen", () => {
    const r = solvePart(part);
    near(r.months, 420, 1e-9, "35 jaar = 420 termijnen");
    near(r.total, r.monthly * r.months, 0.01, "totaal = maandbedrag × looptijd");
    near(r.interest, r.total - 25000, 0.01, "rente = totaal − restschuld");
  });

  test("REGRESSIE: hoger maandbedrag verlaagt looptijd én totaal", () => {
    // De oude versie rekende totaal = maandbedrag × oorspronkelijke looptijd.
    // Sneller aflossen liet het totaal daardoor stijgen in plaats van dalen.
    const basis = solvePart(part);
    const sneller = solvePart({ ...part, driver: "maand", monthly: basis.monthly * 2 });
    assert.ok(sneller.months < basis.months, "looptijd moet korter worden");
    assert.ok(sneller.total < basis.total, "totaal moet lager worden");
    assert.ok(sneller.total < basis.monthly * 2 * basis.months, "en lager dan de oude, foute formule");
  });

  test("de drie stuurwielen wijzen naar hetzelfde punt", () => {
    const a = solvePart({ ...part, driver: "jaren", years: 15 });
    const b = solvePart({ ...part, driver: "maand", monthly: a.monthly });
    const c = solvePart({ ...part, driver: "totaal", total: a.total });
    near(b.months, a.months, 0.05, "maandbedrag terug naar looptijd");
    near(c.months, a.months, 0.05, "totaal terug naar looptijd");
    near(c.monthly, a.monthly, 0.05, "totaal terug naar maandbedrag");
  });

  test("randgevallen", () => {
    const telaag = solvePart({ ...part, driver: "maand", monthly: 40 });
    assert.equal(telaag.ok, false, "onder de maandrente kan niet");
    assert.equal(telaag.reason, "telaag");
    near(telaag.minPay, (25000 * 0.0256) / 12, 0.01, "minimum = de rente zelf");

    const tekleintotaal = solvePart({ ...part, driver: "totaal", total: 20000 });
    assert.equal(tekleintotaal.ok, false, "totaal onder de restschuld kan niet");

    near(solvePart({ ...part, balance: 0 }).monthly, 0, 1e-9, "geen schuld, geen last");
    near(payFor(12000, 0, 120), 100, 1e-9, "renteloos: gewoon delen");
    assert.equal(monthsFor(12000, 0, 100), 120, "renteloos: inverse klopt");
  });
});

describe("studieschuld: gesplitst met verschillende rentes", () => {
  const duo = {
    parts: [
      { id: 1, label: "Studievoorschot", balance: 20000, rate: 2.56, driver: "jaren", years: 35 },
      { id: 2, label: "Oude regeling", balance: 8000, rate: 4.2, driver: "jaren", years: 15 },
    ],
    extra: 0,
    extraTarget: "auto",
  };

  test("delen worden apart gerekend en dan opgeteld", () => {
    const r = solveDuo(duo);
    const p1 = solvePart(duo.parts[0]);
    const p2 = solvePart(duo.parts[1]);
    near(r.balance, 28000, 0.01, "totale restschuld");
    near(r.monthly, p1.monthly + p2.monthly, 0.01, "maandbedrag is de som van de delen");
    near(r.total, p1.total + p2.total, 0.01, "totaal is de som van de delen");
    near(r.interest, r.total - 28000, 0.01, "rente over het geheel");
    near(r.months, Math.max(p1.months, p2.months), 0.01, "looptijd = het langste deel");
  });

  test("één gemiddelde rente zou een ander antwoord geven", () => {
    // Precies waarom de delen apart moeten blijven staan.
    const r = solveDuo(duo);
    const samengevoegd = solvePart({ id: 9, balance: 28000, rate: r.avgRate, driver: "jaren", years: 35 });
    assert.ok(
      Math.abs(samengevoegd.monthly - r.monthly) > 5,
      "samenvoegen op gemiddelde rente wijkt merkbaar af — delen apart houden"
    );
  });

  test("auto kiest het deel dat feitelijk het meeste bespaart", () => {
    // Let op: dat is niet automatisch de hoogste rente. Deel 1 staat op
    // 2,56% maar loopt 35 jaar; deel 2 op 4,2% maar nog 15 jaar. Over die
    // veel langere looptijd spaart een euro op deel 1 méér rente uit.
    // De vuistregel "hoogste rente eerst" geldt bij gelijke looptijden.
    const auto = solveDuo({ ...duo, extra: 100, extraTarget: "auto" });
    const opDeel1 = solveDuo({ ...duo, extra: 100, extraTarget: 1 });
    const opDeel2 = solveDuo({ ...duo, extra: 100, extraTarget: 2 });
    assert.ok(
      auto.interestSaved >= opDeel1.interestSaved && auto.interestSaved >= opDeel2.interestSaved,
      "auto moet minstens zo goed zijn als elke handmatige keuze"
    );
    assert.equal(auto.autoGekozen, true);
    assert.equal(auto.alternatieven.length, 2, "beide alternatieven worden doorgerekend");
  });

  test("handmatig doelwit wordt gerespecteerd", () => {
    const hand = solveDuo({ ...duo, extra: 100, extraTarget: 2 });
    assert.equal(hand.targetId, 2);
    assert.equal(hand.autoGekozen, false);
    assert.equal(hand.parts.find((p) => p.id === 2).extra, 100, "de extra landt op het gekozen deel");
    assert.equal(hand.parts.find((p) => p.id === 1).extra, 0, "en nergens anders");
  });

  test("lege en gedeeltelijk gevulde schuld", () => {
    const leeg = solveDuo({ parts: [{ id: 1, balance: 0, rate: 2.5, driver: "jaren", years: 35 }], extra: 0 });
    assert.equal(leeg.empty, true);
    near(leeg.monthly, 0, 1e-9, "geen last");

    const half = solveDuo({
      parts: [
        { id: 1, balance: 0, rate: 2.5, driver: "jaren", years: 35 },
        { id: 2, balance: 5000, rate: 3.0, driver: "jaren", years: 10 },
      ],
      extra: 0,
      extraTarget: "auto",
    });
    assert.equal(half.targetId, 2, "een leeg deel kan geen doelwit zijn");
    assert.ok(half.monthly > 0);
  });

  test("migratie vanaf het oude formaat met één rente", () => {
    const oud = { balance: 25000, rate: 2.56, driver: "jaren", years: 35, monthly: 0, total: 0 };
    const nieuw = migrateDuo(oud);
    assert.equal(nieuw.parts.length, 1);
    near(solveDuo(nieuw).monthly, solvePart({ ...oud, id: 1 }).monthly, 0.01, "zelfde uitkomst als voorheen");
    assert.equal(migrateDuo(nieuw), nieuw, "al gemigreerd blijft ongemoeid");
  });
});

/* ============================================================
   VASTE LASTEN, JAREN, KASSTROOM, HYPOTHEEK
   ============================================================ */
describe("vaste lasten: gedeeld en persoonlijk", () => {
  const s = clone(DEFAULTS);
  s.years[2026].lasten = [
    { id: 1, label: "huur", amount: 1600, shared: true },
    { id: 2, label: "telefoon", amount: 40, shared: false },
  ];

  test("splitsing en aandeel", () => {
    const c = computeYear(s, "2026");
    near(c.lastenGedeeld, 1600, 0.01, "gedeeld");
    near(c.lastenPersoonlijk, 40, 0.01, "persoonlijk");
    near(c.lastenMaand, 840, 0.01, "jouw deel bij 50%");
    near(c.lastenHuishouden, 1640, 0.01, "huishouden totaal");
  });

  test("aandeel schuift mee", () => {
    near(computeYear({ ...s, lastenShare: 60 }, "2026").lastenMaand, 1000, 0.01, "bij 60%");
    near(computeYear({ ...s, lastenShare: 0 }, "2026").lastenMaand, 40, 0.01, "bij 0% alleen persoonlijk");
    near(computeYear({ ...s, lastenShare: 100 }, "2026").lastenMaand, 1640, 0.01, "bij 100% alles");
  });
});

describe("2027 is een eigen jaar", () => {
  const c = computeYear(DEFAULTS, "2027");
  test("vol jaar loondienst", () => {
    near(c.maanden, 12, 1e-9);
    near(c.basisloon, 54000, 0.01);
  });
  test("winstdeling niet naar rato", () => {
    near(c.wdBruto, 2500, 0.01, "volledig jaarbedrag");
  });
  test("jaren zijn onafhankelijk", () => {
    const s = clone(DEFAULTS);
    s.years[2027].job.gross = 5000;
    assert.equal(computeYear(s, "2026").basisloon, 13500, "2026 blijft ongemoeid");
    near(computeYear(s, "2027").basisloon, 60000, 0.01, "2027 volgt de nieuwe waarde");
  });
});

describe("kasstroom en hypotheek", () => {
  const s = clone(DEFAULTS);
  s.potjes = [{ id: 1, label: "buffer", amount: 5000, doel: 10000 }];
  s.duo.parts[0].balance = 20000;
  s.duo.parts[1].balance = 8000;
  s.huis.partnerEnabled = true;
  s.huis.partnerIncome = 40000;
  const now = new Date("2026-07-15");
  const c = compute(s, now);

  test("startsaldo komt uit de potjes", () => {
    near(c.potTotaal, 5000, 0.01);
    near(c.ledger[0].saldo, 5000 + c.ledger[0].netto, 0.01);
  });

  test("ledger loopt van de huidige maand tot eind 2028, aanslag elk jaar in maart", () => {
    // vanaf juli 2026: 6 maanden in 2026 + 12 in 2027 + 12 in 2028
    assert.equal(c.ledger.length, 30);
    assert.equal(c.ledger[0].jaar, 2026);
    assert.equal(c.ledger[0].m, 7, "begint bij de huidige maand, niet januari");
    const maart2027 = c.ledger.find((r) => r.jaar === 2027 && r.m === 3);
    assert.ok(maart2027.posten.includes("teruggaaf") || maart2027.posten.includes("aanslag"));
    const maart2028 = c.ledger.find((r) => r.jaar === 2028 && r.m === 3);
    assert.ok(maart2028.posten.includes("teruggaaf") || maart2028.posten.includes("aanslag"), "2028 krijgt ook de aanslag over het jaar ervoor");
  });

  test("winstdeling 2027 valt in vier kwartalen", () => {
    const kw = c.ledger.filter((r) => r.jaar === 2027 && r.posten.includes("winstdeling"));
    assert.equal(kw.length, 4);
    assert.deepEqual(kw.map((r) => r.m), [3, 6, 9, 12]);
  });

  test("studieschuld drukt op de kasstroom", () => {
    assert.ok(c.duoMaand > 0);
    near(c.ledger[0].uitgaven, c.perYear["2026"].lastenMaand + c.duoMaand, 0.01);
  });

  test("partnerinkomen verhoogt de leenruimte", () => {
    near(c.partnerToets, 43200, 1, "40.000 + 8% vakantiegeld");
    assert.ok(c.maxHypotheek > c.maxHypotheekSolo);
    near(c.partnerWinst, c.maxHypotheek - c.maxHypotheekSolo, 0.01);
  });

  test("studieschuld verlaagt de leenruimte", () => {
    assert.ok(c.duoKost > 0, "de maandlast gaat van de woonlast af");
    const zonder = compute({ ...s, duo: { parts: [], extra: 0, extraTarget: "auto" } }, now);
    assert.ok(zonder.maxHypotheek > c.maxHypotheek);
  });
});

describe("partnerspaargeld telt alleen mee in het huis-spaardoel", () => {
  const now = new Date("2026-07-15");
  const base = clone(DEFAULTS);
  base.potjes = [{ id: 1, label: "buffer", amount: 1000, doel: 0 }];
  base.huis.partnerEnabled = true;
  base.huis.partnerSavings = 4000;
  base.huis.partnerSavingsPerMonth = 200;

  test("spaargeld nu en eind-2028-saldo tellen de partner mee, maar de gedeelde kasstroom niet", () => {
    const c = compute(base, now);
    near(c.samenSpaargeldNu, 5000, 0.01, "1.000 van jou + 4.000 van de partner");
    near(c.samenEindSaldo, c.eindSaldo + 4000 + 200 * c.ledger.length, 0.01, "partner-instroom over de hele ledger");
    // de gedeelde cijfers (Sparen, Overzicht) blijven ongemoeid
    near(c.potTotaal, 1000, 0.01, "potTotaal blijft alleen die van jou");
    near(c.ledger[c.ledger.length - 1].saldo, c.eindSaldo, 0.01, "de ledger zelf bevat geen partnerspaargeld");
  });

  test("zonder partner telt er niets bij", () => {
    const zonder = clone(base);
    zonder.huis.partnerEnabled = false;
    const c = compute(zonder, now);
    near(c.samenSpaargeldNu, c.potTotaal, 0.01);
    near(c.samenEindSaldo, c.eindSaldo, 0.01);
  });

  test("partnerspaargeld kan het spaardoel eerder laten halen", () => {
    const zonder = clone(base);
    zonder.huis.partnerEnabled = false;
    const metC = compute(base, now);
    const zonderC = compute(zonder, now);
    if (metC.maandenTotDoel && zonderC.maandenTotDoel) {
      const metIdx = metC.ledger.findIndex((r) => r.jaar === metC.maandenTotDoel.jaar && r.m === metC.maandenTotDoel.m);
      const zonderIdx = zonderC.ledger.findIndex((r) => r.jaar === zonderC.maandenTotDoel.jaar && r.m === zonderC.maandenTotDoel.m);
      assert.ok(metIdx <= zonderIdx, "met partnerspaargeld wordt het doel niet later gehaald");
    }
  });
});

describe("kasstroom begint bij de huidige maand", () => {
  test("maanden voor nu ontbreken, en het lopende jaar gebruikt alleen de prognose", () => {
    const s = clone(DEFAULTS);
    s.years[2026].job.active = false;
    s.years[2026].zzp.realisedRevenue = 100000;
    s.years[2026].zzp.realisedCosts = 0;
    s.years[2026].zzp.forecastRevenue = 600;
    s.years[2026].zzp.forecastCosts = 0;
    const c = compute(s, new Date("2026-07-15"));
    assert.equal(c.ledger[0].jaar, 2026);
    assert.equal(c.ledger[0].m, 7, "eerste rij is de huidige maand, niet januari");
    near(
      c.ledger[0].inkomen,
      100,
      0.01,
      "alleen de prognose (600 over de 6 resterende maanden) telt mee, niet de 100.000 die al gerealiseerd is"
    );
  });

  test("zzp-omzet telt pas mee vanaf de start van de loondienst", () => {
    // DEFAULTS 2026: loondienst start in oktober, zzp loopt het hele jaar door.
    const s = clone(DEFAULTS);
    const c = compute(s, new Date("2026-07-15"));
    const voorOktober = c.ledger.filter((r) => r.jaar === 2026 && r.m < 10);
    assert.ok(voorOktober.length > 0, "er zijn maanden voor oktober in de ledger");
    voorOktober.forEach((r) => {
      assert.equal(r.inkomen, 0, `geen inkomen in maand ${r.m}, vóór de loondienst start`);
      assert.ok(!r.posten.includes("zzp"), "zzp-omzet telt nog niet mee vóór oktober");
    });
    const oktober = c.ledger.find((r) => r.jaar === 2026 && r.m === 10);
    assert.ok(oktober.inkomen > 0, "vanaf oktober is er weer inkomen");
  });

  test("zonder loondienst dit jaar telt zzp-omzet gewoon vanaf het begin", () => {
    const s = clone(DEFAULTS);
    s.years[2026].job.active = false;
    s.years[2026].zzp.forecastRevenue = 600;
    s.years[2026].zzp.forecastCosts = 0;
    const c = compute(s, new Date("2026-07-15"));
    assert.ok(c.ledger[0].posten.includes("zzp"), "geen loondienst dit jaar: geen wachtgrens op de zzp-omzet");
  });
});

describe("extra aflossing: effect op de totalen", () => {
  const duo = {
    parts: [
      { id: 1, label: "Studievoorschot", balance: 20000, rate: 2.56, driver: "jaren", years: 35 },
      { id: 2, label: "Oude regeling", balance: 8000, rate: 4.2, driver: "jaren", years: 15 },
    ],
    extra: 0,
    extraTarget: "auto",
  };

  test("maandlast stijgt met precies de extra, totaal daalt", () => {
    const zonder = solveDuo(duo);
    const met = solveDuo({ ...duo, extra: 100 });
    near(met.monthly, zonder.monthly + 100, 0.01, "maandlast");
    assert.ok(met.total < zonder.total, "totaal moet dalen");
    assert.ok(met.interestSaved > 0, "er wordt rente bespaard");
    near(met.interestSaved, zonder.interest - met.interest, 1, "bespaarde rente sluit aan op het verschil");
  });
});

describe("losse bonussen", () => {
  const now = new Date("2026-07-15");
  const met = clone(DEFAULTS);
  met.years[2027].bonussen = [{ id: 1, label: "Jaarbonus", month: 4, amount: 3000 }];
  const zonder = clone(DEFAULTS);

  test("bonus is bijzonder loon: telt mee in loon en box 1", () => {
    const a = computeYear(met, "2027");
    const b = computeYear(zonder, "2027");
    near(a.bonusTotaal, 3000, 0.01);
    near(a.loon - b.loon, 3000, 0.01, "loon stijgt met de bonus");
    near(a.box1 - b.box1, 3000, 0.01, "box 1 stijgt met de bonus");
    near(a.inhoudingBijzonder - b.inhoudingBijzonder, 3000 * a.bijzonderTarief, 0.01, "bijzonder tarief op de bonus");
  });

  test("kasstroom: netto bonus in de gekozen maand, alleen in dat jaar", () => {
    const c = compute(met, now);
    const d = compute(zonder, now);
    const rij = (x, j, m) => x.ledger.find((r) => r.jaar === j && r.m === m);
    const tarief = c.perYear["2027"].bijzonderTarief;
    assert.ok(rij(c, 2027, 4).posten.includes("bonus"));
    near(rij(c, 2027, 4).inkomen - rij(d, 2027, 4).inkomen, 3000 * (1 - tarief), 0.01, "netto bonus in april 2027");
    near(rij(c, 2027, 5).inkomen, rij(d, 2027, 5).inkomen, 0.01, "andere maanden ongemoeid");
    near(rij(c, 2028, 4).inkomen, rij(d, 2028, 4).inkomen, 0.01, "ander jaar ongemoeid");
  });

  test("maandelijks doorlopende bonus: elke maand vanaf de startmaand t/m december", () => {
    const loop = clone(DEFAULTS);
    loop.years[2027].bonussen = [{ id: 1, label: "Toeslag", month: 10, amount: 200, recurring: true }];
    near(computeYear(loop, "2027").bonusTotaal, 600, 0.01, "okt, nov, dec = 3 × 200");
    const c = compute(loop, now);
    const d = compute(zonder, now);
    const tarief = c.perYear["2027"].bijzonderTarief;
    for (const m of [10, 11, 12]) {
      const v = c.ledger.find((r) => r.jaar === 2027 && r.m === m).inkomen - d.ledger.find((r) => r.jaar === 2027 && r.m === m).inkomen;
      near(v, 200 * (1 - tarief), 0.01, `maand ${m}`);
    }
    near(c.ledger.find((r) => r.jaar === 2027 && r.m === 9).inkomen, d.ledger.find((r) => r.jaar === 2027 && r.m === 9).inkomen, 0.01, "vóór de startmaand niets");
  });

  test("doorlopende bonus met eindmaand stopt na die maand", () => {
    const paar = clone(DEFAULTS);
    paar.years[2027].bonussen = [{ id: 1, label: "Project", month: 3, endMonth: 5, amount: 500, recurring: true }];
    near(computeYear(paar, "2027").bonusTotaal, 1500, 0.01, "mrt, apr, mei = 3 × 500");
    const c = compute(paar, now);
    const d = compute(zonder, now);
    const v = (m) => c.ledger.find((r) => r.jaar === 2027 && r.m === m).inkomen - d.ledger.find((r) => r.jaar === 2027 && r.m === m).inkomen;
    assert.ok(v(5) > 0, "mei telt nog mee");
    near(v(6), 0, 0.01, "juni niet meer");
  });

  test("oude opslag zonder bonussen blijft werken", () => {
    const oud = clone(DEFAULTS);
    delete oud.years[2027].bonussen;
    assert.deepEqual(hydrateState(oud).years[2027].bonussen, []);
  });
});

describe("vakantiegeld in mei telt mee in het jaar van uitbetaling", () => {
  test("2026 heeft niets uit een vorig jaar", () => {
    near(computeYear(DEFAULTS, "2026").vakantiegeldVorigJaar, 0, 1e-9, "geen 2025");
  });
  test("2027 krijgt 3 maanden opbouw, 2028 twaalf", () => {
    const c27 = computeYear(DEFAULTS, "2027");
    near(c27.vakantiegeldVorigJaar, 1080, 0.01, "3 × 4.500 × 8%");
    near(c27.loon, 54000 + 2500 + 1080, 0.01, "in het loon");
    near(computeYear(DEFAULTS, "2028").vakantiegeldVorigJaar, 4320, 0.01, "12 × 4.500 × 8%");
  });
  test("maandelijks uitbetaald in het vorige jaar telt niet dubbel", () => {
    const s = clone(DEFAULTS);
    s.years["2026"].job.vakantiegeldTiming = "monthly";
    near(computeYear(s, "2027").vakantiegeldVorigJaar, 0, 1e-9, "al uitbetaald");
  });
});

describe("netto bedragen", () => {
  test("netto inkomen rekent met de volle winst, niet de winst na mkb-vrijstelling", () => {
    const c = computeYear(DEFAULTS, "2026");
    near(c.nettoInkomen, 17712.88 + 14125 - 2045.97, 0.01, "winst + loon − belasting");
  });
  test("maandelijks vakantiegeld zit in het netto maandloon", () => {
    const s = clone(DEFAULTS);
    s.years["2027"].job.vakantiegeldTiming = "monthly";
    const c = computeYear(s, "2027");
    near(c.nettoLoonMaand, 4500 * 1.08 - c.whMaand, 0.01, "bruto incl. 8% − loonheffing");
  });
  test("netto inhoudingen verlagen het netto, niet de aanslag", () => {
    const s = clone(DEFAULTS);
    s.years["2027"].job.nettoInhouding = 10;
    const c = computeYear(s, "2027");
    const zonder = computeYear(DEFAULTS, "2027");
    near(c.nettoLoonMaand, zonder.nettoLoonMaand - 10, 0.01, "per maand");
    near(c.nettoInkomen, zonder.nettoInkomen - 120, 0.01, "per jaar");
    near(c.verschuldigd, zonder.verschuldigd, 0.01, "belasting gelijk");
  });
});
