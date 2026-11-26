import { PARAMS, YEARS } from "./params.js";

const emptyLasten = () => [
  { id: 1, label: "Huur / hypotheek", amount: 0, shared: true },
  { id: 2, label: "Energie & water", amount: 0, shared: true },
  { id: 3, label: "Internet & tv", amount: 0, shared: true },
  { id: 4, label: "Boodschappen", amount: 0, shared: true },
  { id: 5, label: "Zorgverzekering", amount: 0, shared: false },
  { id: 6, label: "Telefoon", amount: 0, shared: false },
  { id: 7, label: "Vervoer", amount: 0, shared: false },
  { id: 8, label: "Abonnementen & overig", amount: 0, shared: false },
];

/* Startwaarden voor een vol jaar loondienst zonder zzp — het patroon dat
   2027 en 2028 allebei gebruiken totdat je ze eigen cijfers geeft. */
const volJaarZzp = () => ({
  realisedRevenue: 0,
  realisedHours: 0,
  realisedCosts: 0,
  forecastRevenue: 0,
  forecastCosts: 0,
  forecastHours: 0,
});
const volJaarJob = () => ({
  active: true,
  gross: 4500,
  startMonth: 1,
  endMonth: 12,
  vakantiegeldPct: 8,
  vakantiegeldTiming: "may",
  dertiende: false,
  loonheffingskorting: true,
  whMethod: "annualised",
  voorlopigeAanslag: 0,
  nettoInhouding: 0,
});
const volJaarWd = () => ({
  enabled: true,
  pct: 1,
  companyProfit: 250000,
  proRata: false,
  monthsCounted: 12,
  frequency: "kwartaal",
  payoutMonth: 12,
});

const clone = (o) => JSON.parse(JSON.stringify(o));

/* Voorgevuld met de werkelijke Notion-cijfers t/m 20 juli 2026. */
export const DEFAULTS = {
  v: 3,
  activeYear: "2026",
  params: YEARS.reduce((acc, y) => {
    acc[y] = clone(PARAMS[y]);
    return acc;
  }, {}),
  years: {
    2026: {
      zzp: {
        realisedRevenue: 17337.5,
        realisedHours: 279,
        realisedCosts: 1324.62,
        forecastRevenue: 2000,
        forecastCosts: 300,
        forecastHours: 32,
      },
      job: {
        active: true,
        gross: 4500,
        startMonth: 10,
        endMonth: 12,
        vakantiegeldPct: 8,
        vakantiegeldTiming: "may",
        dertiende: false,
        loonheffingskorting: true,
        whMethod: "annualised",
        voorlopigeAanslag: 0,
        nettoInhouding: 0,
      },
      wd: { enabled: true, pct: 1, companyProfit: 250000, proRata: true, monthsCounted: 3, frequency: "jaar", payoutMonth: 12 },
      lasten: emptyLasten(),
      bonussen: [],
    },
    2027: {
      zzp: volJaarZzp(),
      job: volJaarJob(),
      wd: volJaarWd(),
      lasten: emptyLasten(),
      bonussen: [],
    },
    2028: {
      zzp: volJaarZzp(),
      job: volJaarJob(),
      wd: volJaarWd(),
      lasten: emptyLasten(),
      bonussen: [],
    },
  },
  lastenShare: 50,

  /* Gesplitste studieschuld: elk deel een eigen rente en looptijd, beide
     met een looptijd van maximaal 35 jaar. De rentes hieronder zijn
     plaatshouders — neem ze over van Mijn DUO. */
  duo: {
    parts: [
      { id: 1, label: "Lening 1", balance: 0, rate: 2.56, driver: "jaren", years: 35, monthly: 0, total: 0 },
      { id: 2, label: "Lening 2", balance: 0, rate: 2.85, driver: "jaren", years: 35, monthly: 0, total: 0 },
    ],
    extra: 0,
    extraTarget: "auto",
  },

  potjes: [
    { id: 1, label: "Buffer / noodfonds", amount: 0, doel: 0 },
    { id: 2, label: "Eigen geld huis", amount: 0, doel: 0 },
    { id: 3, label: "Belasting apart gezet", amount: 0, doel: 0 },
  ],
  huis: {
    price: 350000,
    mortgageRate: 4.0,
    lastPct: 26,
    kostenKoperPct: 3.5,
    overdrachtsbelasting: "starter",
    countZzp: 0,
    partnerEnabled: false,
    partnerIncome: 0,
    partnerVakantiegeld: true,
    partnerDuo: 0,
    partnerSavings: 0,
    partnerSavingsPerMonth: 0,
    actualOffer: 0,
  },
};
