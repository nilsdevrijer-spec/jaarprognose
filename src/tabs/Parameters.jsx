import React from "react";
import { Field, Line, Panel, Note } from "../ui/primitives.jsx";
import { eur } from "../engine/format.js";
import { ak, PARAMS, YEARS } from "../engine/params.js";

export default function Parameters({ s, setS, c, y, P, Y, up, upY, upParam, setLasten, copyYear }) {
  return (
    <>
          <Panel kicker={"Fiscale parameters · " + Y} title="Parameters" wide>
            <Note>
              {P.verified
                ? "Deze cijfers zijn tijdens het bouwen stuk voor stuk tegen de bron gecontroleerd (Rijksoverheid, Belastingdienst, Belastingplan 2026). Pas ze alleen aan als je een nieuwere bron hebt."
                : `Het Belastingplan ${Y} is nog niet gepubliceerd; deze cijfers zijn de 2026-waarden als plaatshouder. Vul de definitieve tarieven in zodra ze bekend zijn — alles hieronder is bewerkbaar.`}
            </Note>
            <div className="rule" />
            <div className="grid2">
              <Field label="Grens schijf 1" prefix="€" value={P.brackets[0].upto} step={100}
                onChange={(v) => upParam("brackets", P.brackets.map((b, i2) => (i2 === 0 ? { ...b, upto: v } : b)))} />
              <Field label="Tarief schijf 1" suffix="%" value={(P.brackets[0].rate * 100).toFixed(2)} step={0.01}
                onChange={(v) => upParam("brackets", P.brackets.map((b, i2) => (i2 === 0 ? { ...b, rate: v / 100 } : b)))} />
              <Field label="Grens schijf 2" prefix="€" value={P.brackets[1].upto} step={100}
                onChange={(v) => upParam("brackets", P.brackets.map((b, i2) => (i2 === 1 ? { ...b, upto: v } : b)))} />
              <Field label="Tarief schijf 2" suffix="%" value={(P.brackets[1].rate * 100).toFixed(2)} step={0.01}
                onChange={(v) => upParam("brackets", P.brackets.map((b, i2) => (i2 === 1 ? { ...b, rate: v / 100 } : b)))} />
              <Field label="Tarief schijf 3" suffix="%" value={(P.brackets[2].rate * 100).toFixed(2)} step={0.01}
                onChange={(v) => upParam("brackets", P.brackets.map((b, i2) => (i2 === 2 ? { ...b, rate: v / 100 } : b)))} />
              <Field label="Algemene heffingskorting max" prefix="€" value={P.ahkMax} step={5} onChange={(v) => upParam("ahkMax", v)} />
              <Field label="AHK afbouw vanaf" prefix="€" value={P.ahkStart} step={100} onChange={(v) => upParam("ahkStart", v)} />
              <Field label="AHK afbouwpercentage" suffix="%" value={(P.ahkTaper * 100).toFixed(3)} step={0.001} onChange={(v) => upParam("ahkTaper", v / 100)} />
              <Field label="Mkb-winstvrijstelling" suffix="%" value={(P.mkbVrijstelling * 100).toFixed(2)} step={0.1} onChange={(v) => upParam("mkbVrijstelling", v / 100)} />
            </div>
            <div className="rule" />
            <div className="kicker">Arbeidskorting — schijven</div>
            {P.akBands.map((b, bi) => (
              <div className="akrow" key={bi}>
                <span className="akl">t/m {eur(b.upto)}</span>
                <span className="lastin"><em>€</em>
                  <input type="number" value={b.base} step={1} onFocus={(e) => e.target.select()}
                    onChange={(e) => upParam("akBands", P.akBands.map((x, j) => (j === bi ? { ...x, base: parseFloat(e.target.value) || 0 } : x)))} />
                </span>
                <span className="lastin"><em>%</em>
                  <input type="number" value={(b.rate * 100).toFixed(3)} step={0.001} onFocus={(e) => e.target.select()}
                    onChange={(e) => upParam("akBands", P.akBands.map((x, j) => (j === bi ? { ...x, rate: (parseFloat(e.target.value) || 0) / 100 } : x)))} />
                </span>
              </div>
            ))}
            <Note>
              Maximale arbeidskorting bij {eur(P.akTopStart)}: {eur(ak(P.akTopStart, P), 2)}. Wijkt dat af van de
              tabel van de Belastingdienst, dan klopt een van de schijven hierboven niet.
            </Note>
            <div className="rule" />
            <button className="add" onClick={() => setS((p) => ({ ...p, params: { ...p.params, [Y]: JSON.parse(JSON.stringify(PARAMS[Y])) } }))}>
              Parameters {Y} terugzetten naar de brongegevens
            </button>
          </Panel>

          <Panel kicker="Jaar overzetten" title={`Invoer kopiëren vanuit ${Y}`}>
            <Note>
              Elk jaar heeft een eigen invoer voor zzp, loondienst, winstdeling en vaste lasten. Wil je een ander jaar
              beginnen met dezelfde uitgangspunten, kopieer ze dan hierheen en pas daarna aan.
            </Note>
            <div className="rule" />
            {YEARS.filter((k) => k !== Y).map((target) => (
              <button
                key={target}
                className="add"
                onClick={() => {
                  if (confirm(`Alle invoer van ${Y} over ${target} heen kopiëren?`)) copyYear(Y, target);
                }}
              >
                {Y} kopiëren naar {target}
              </button>
            ))}
            <div className="rule" />
            {YEARS.map((k) => (
              <Line key={k} k={`Box 1-inkomen ${k}`} v={eur(c.perYear[k].box1)} />
            ))}
            {YEARS.map((k) => (
              <Line key={k} k={`Verschuldigd ${k}`} v={eur(c.perYear[k].verschuldigd)} indent />
            ))}
            {YEARS.map((k) => (
              <Line
                key={k}
                k={c.perYear[k].saldo >= 0 ? `Teruggaaf ${k}` : `Bijbetalen ${k}`}
                v={eur(Math.abs(c.perYear[k].saldo))}
                indent
                tone={c.perYear[k].saldo >= 0 ? "good" : "flag"}
              />
            ))}
          </Panel>
        </>
  );
}
