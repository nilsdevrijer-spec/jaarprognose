import React, { useState, useMemo } from "react";

import { CSS } from "./styles.js";
import { DEFAULTS } from "./engine/defaults.js";
import { YEARS } from "./engine/params.js";
import { compute } from "./engine/compute.js";
import { eur, pct } from "./engine/format.js";
import { hydrateState } from "./rules/hydrateState.js";
import { usePersistedState } from "./hooks/usePersistedState.js";

import YearStrip from "./ui/YearStrip.jsx";

import Overzicht from "./tabs/Overzicht.jsx";
import Inkomen from "./tabs/Inkomen.jsx";
import Belasting from "./tabs/Belasting.jsx";
import Studieschuld from "./tabs/Studieschuld.jsx";
import Lasten from "./tabs/Lasten.jsx";
import Sparen from "./tabs/Sparen.jsx";
import Huis from "./tabs/Huis.jsx";
import Parameters from "./tabs/Parameters.jsx";

const TABS = [
  ["overzicht", "Overzicht", Overzicht],
  ["inkomen", "Inkomen", Inkomen],
  ["belasting", "Belasting", Belasting],
  ["studieschuld", "Studieschuld", Studieschuld],
  ["lasten", "Vaste lasten", Lasten],
  ["sparen", "Sparen", Sparen],
  ["huis", "Huis kopen", Huis],
  ["parameters", "Parameters", Parameters],
];

const STORAGE_KEY = "jaarprognose:v3";

export default function App() {
  const [s, setS, status] = usePersistedState(STORAGE_KEY, DEFAULTS, hydrateState);
  const [tab, setTab] = useState("overzicht");

  const c = useMemo(() => compute(s), [s]);
  const Y = s.activeYear;
  const y = s.years[Y];
  const P = s.params[Y];

  const up = (sec, key, val) => setS((p) => ({ ...p, [sec]: { ...p[sec], [key]: val } }));
  const upY = (sec, key, val) =>
    setS((p) => ({
      ...p,
      years: {
        ...p.years,
        [p.activeYear]: { ...p.years[p.activeYear], [sec]: { ...p.years[p.activeYear][sec], [key]: val } },
      },
    }));
  const upParam = (key, val) =>
    setS((p) => ({ ...p, params: { ...p.params, [p.activeYear]: { ...p.params[p.activeYear], [key]: val } } }));
  const setLasten = (fn) =>
    setS((p) => ({
      ...p,
      years: { ...p.years, [p.activeYear]: { ...p.years[p.activeYear], lasten: fn(p.years[p.activeYear].lasten) } },
    }));
  const copyYear = (from, to) =>
    setS((p) => ({ ...p, years: { ...p.years, [to]: JSON.parse(JSON.stringify(p.years[from])) } }));

  const setBonussen = (fn) =>
    setS((p) => ({
      ...p,
      years: { ...p.years, [p.activeYear]: { ...p.years[p.activeYear], bonussen: fn(p.years[p.activeYear].bonussen || []) } },
    }));
  const copyLasten = (from, to) =>
    setS((p) => ({
      ...p,
      years: { ...p.years, [to]: { ...p.years[to], lasten: JSON.parse(JSON.stringify(p.years[from].lasten)) } },
    }));

  const ctx = { s, setS, c, y, P, Y, up, upY, upParam, setLasten, setBonussen, copyYear, copyLasten };
  const Active = TABS.find(([k]) => k === tab)?.[2] || Overzicht;

  return (
    <div className="app">
      <style>{CSS}</style>

      <header className="hdr">
        <div className="hdr-top">
          <div>
            <div className="kicker">Jaarprognose · belastingjaar {Y}</div>
            <h1>Waar sta ik, en wat kost de volgende euro?</h1>
          </div>
          <div className="hdr-right">
            <div className="yearsel">
              {YEARS.map((k) => (
                <button key={k} className={Y === k ? "on" : ""} onClick={() => setS((p) => ({ ...p, activeYear: k }))}>
                  {k}
                </button>
              ))}
            </div>
            <div className="save">{status}</div>
          </div>
        </div>

        <YearStrip y={y} c={c} jaar={+Y} />

        <div className="stats">
          <div className="stat">
            <span className="stat-l">Box 1-inkomen</span>
            <span className="stat-v">{eur(c.box1)}</span>
          </div>
          <div className="stat">
            <span className="stat-l">Belastingdruk</span>
            <span className="stat-v">{pct(c.effectief)}</span>
            <span className="stat-s">gemiddeld over heel het jaar</span>
          </div>
          <div className="stat">
            <span className="stat-l">Netto inkomen</span>
            <span className="stat-v">{eur(c.box1 - c.verschuldigd)}</span>
            <span className="stat-s">box 1 na belasting</span>
          </div>
          <div className="stat">
            <span className="stat-l">Inkomstenbelasting</span>
            <span className="stat-v">{eur(c.verschuldigd)}</span>
          </div>
          <div className="stat">
            <span className="stat-l">{c.saldo >= 0 ? "Terug bij aangifte" : "Bijbetalen"}</span>
            <span className={"stat-v " + (c.saldo >= 0 ? "t-good" : "t-flag")}>{eur(Math.abs(c.saldo))}</span>
            <span className="stat-s">vanaf 1 maart {+Y + 1}</span>
          </div>
          <div className="stat">
            <span className="stat-l">Marginaal tarief</span>
            <span className="stat-v">{pct(c.marginaal)}</span>
            <span className="stat-s">op de volgende euro</span>
          </div>
        </div>
      </header>

      <nav className="tabs">
        {TABS.map(([k, l]) => (
          <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </nav>

      <main>
        <Active {...ctx} />
      </main>

      <footer>
        <p>
          Box 3, toeslagen, hypotheekrenteaftrek en een fiscale partner in de belastingberekening zitten er niet in —
          het partnerinkomen bij Huis kopen is alleen een leencapaciteitsindicatie. Dit is een prognosemodel, geen
          belastingadvies — laat de aangifte over een gebroken jaar door een boekhouder controleren.
        </p>
        <button
          className="reset"
          onClick={() => {
            if (confirm("Alle ingevoerde cijfers terugzetten naar de startwaarden?")) setS(DEFAULTS);
          }}
        >
          Cijfers terugzetten
        </button>
      </footer>
    </div>
  );
}
