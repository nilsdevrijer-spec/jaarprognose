import React from "react";
import { Field, Line, Panel, Note } from "../ui/primitives.jsx";
import { eur, pct } from "../engine/format.js";
import { YEARS } from "../engine/params.js";

export default function Lasten({ s, setS, c, y, P, Y, up, upY, upParam, setLasten, copyLasten }) {
  return (
    <>
          <Panel kicker={"Maandelijks · " + Y} title="Vaste lasten" wide>
            <Note>
              Zet per post of je hem samen draagt of alleen. Van de gedeelde posten telt alleen jouw aandeel mee in je
              spaarruimte; het huishouden als geheel zie je eronder.
            </Note>
            <div className="rule" />
            <Field
              label="Jouw aandeel in de gedeelde lasten"
              suffix="%"
              value={s.lastenShare}
              onChange={(v) => setS((p) => ({ ...p, lastenShare: Math.max(0, Math.min(100, v)) }))}
              step={5}
              width={280}
              hint="50% bij gelijk delen; naar inkomen verdelen kan ook"
            />
            <div className="rule" />
            {["gedeeld", "persoonlijk"].map((kind) => {
              const shared = kind === "gedeeld";
              const rows = y.lasten.map((l, i) => [l, i]).filter(([l]) => !!l.shared === shared);
              return (
                <div key={kind} className="lastgroup">
                  <div className="lastgroup-h">
                    <span>{shared ? "Gedeeld met partner" : "Persoonlijk"}</span>
                    <span className="num">
                      {eur(shared ? c.lastenGedeeld : c.lastenPersoonlijk, 2)}
                    </span>
                  </div>
                  {rows.length === 0 && <p className="lastempty">geen posten</p>}
                  {rows.map(([l, i]) => (
                    <div className="lastrow" key={l.id}>
                      <input
                        className="lastlabel"
                        value={l.label}
                        onChange={(e) => setLasten((L) => L.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                      />
                      <button
                        className={"sharebtn" + (l.shared ? " on" : "")}
                        onClick={() => setLasten((L) => L.map((x, j) => (j === i ? { ...x, shared: !x.shared } : x)))}
                        title="Wisselen tussen gedeeld en persoonlijk"
                      >
                        {l.shared ? "gedeeld" : "eigen"}
                      </button>
                      <span className="lastin">
                        <em>€</em>
                        <input
                          type="number"
                          value={l.amount}
                          step={5}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            setLasten((L) => L.map((x, j) => (j === i ? { ...x, amount: e.target.value === "" ? 0 : parseFloat(e.target.value) } : x)))
                          }
                        />
                      </span>
                      <button className="del" onClick={() => setLasten((L) => L.filter((_, j) => j !== i))} aria-label="Regel verwijderen">
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    className="add"
                    onClick={() => setLasten((L) => [...L, { id: Date.now(), label: "Nieuwe post", amount: 0, shared }])}
                  >
                    + {shared ? "gedeelde" : "persoonlijke"} post
                  </button>
                </div>
              );
            })}
            <div className="rule" />
            <Line k="Gedeeld · hele huishouden" v={eur(c.lastenGedeeld, 2)} />
            <Line k={`Jouw aandeel daarvan (${s.lastenShare}%)`} v={eur(c.lastenJouwDeelGedeeld, 2)} indent />
            <Line k="Persoonlijk" v={eur(c.lastenPersoonlijk, 2)} />
            <Line k="Jouw vaste lasten per maand" v={eur(c.lastenMaand, 2)} strong />
            <Line k="Per jaar" v={eur(c.lastenMaand * 12)} indent />
            <Line k="Huishouden totaal per maand" v={eur(c.lastenHuishouden, 2)} indent note="jij + partner samen" />
            <Line
              k="Als deel van je netto maandinkomen"
              v={c.nettoLoonMaand > 0 ? pct(c.lastenMaand / c.nettoLoonMaand) : "—"}
              indent
              tone={c.lastenMaand / Math.max(1, c.nettoLoonMaand) > 0.6 ? "flag" : undefined}
            />
            {c.lastenHuishouden === 0 && (
              <Note tone="flag">Alles staat nog op nul — de spaar- en huisprognose zijn pas betekenisvol als hier cijfers staan.</Note>
            )}
            <div className="rule" />
            {YEARS.filter((k) => k !== Y).map((target) => (
              <button key={target} className="add" onClick={() => copyLasten(Y, target)}>
                Deze lasten kopiëren naar {target}
              </button>
            ))}
          </Panel>
        </>
  );
}
