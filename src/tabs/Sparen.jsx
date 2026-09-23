import React from "react";
import { Line, Panel, Note } from "../ui/primitives.jsx";
import { eur, MONTHS } from "../engine/format.js";

export default function Sparen({ s, setS, c, y, P, Y, up, upY, upParam, setLasten, copyYear }) {
  return (
    <>
          <Panel kicker="Startpunt" title="Waar je geld nu staat" wide>
            <Note>
              Splits je spaargeld op naar waar het voor bedoeld is. De optelsom is het startsaldo van de prognose
              hieronder; een doelbedrag per potje is optioneel.
            </Note>
            <div className="rule" />
            <div className="pot-h">
              <span>potje</span>
              <span>saldo</span>
              <span>doel</span>
              <span />
            </div>
            {s.potjes.map((p, i) => {
              const setPot = (patch) =>
                setS((st) => ({ ...st, potjes: st.potjes.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
              const vol = +p.doel > 0 ? Math.min(100, ((+p.amount || 0) / +p.doel) * 100) : 0;
              return (
                <div className="potrow" key={p.id}>
                  <input className="lastlabel" value={p.label} onChange={(e) => setPot({ label: e.target.value })} />
                  <span className="lastin">
                    <em>€</em>
                    <input type="number" value={p.amount} step={100} onFocus={(e) => e.target.select()}
                      onChange={(e) => setPot({ amount: e.target.value === "" ? 0 : parseFloat(e.target.value) })} />
                  </span>
                  <span className="lastin">
                    <em>€</em>
                    <input type="number" value={p.doel} step={500} onFocus={(e) => e.target.select()}
                      onChange={(e) => setPot({ doel: e.target.value === "" ? 0 : parseFloat(e.target.value) })} />
                  </span>
                  <button className="del" onClick={() => setS((st) => ({ ...st, potjes: st.potjes.filter((_, j) => j !== i) }))} aria-label="Potje verwijderen">
                    ×
                  </button>
                  {+p.doel > 0 && (
                    <div className="potbar">
                      <div className="potbar-f" style={{ width: vol + "%" }} />
                    </div>
                  )}
                </div>
              );
            })}
            <button className="add" onClick={() => setS((st) => ({ ...st, potjes: [...st.potjes, { id: Date.now(), label: "Nieuw potje", amount: 0, doel: 0 }] }))}>
              + Potje toevoegen
            </button>
            <div className="rule" />
            <Line k="Totaal spaargeld nu" v={eur(c.potTotaal)} strong />
            {c.potDoel > 0 && <Line k="Samen gestelde doelen" v={eur(c.potDoel)} indent note={c.potTotaal >= c.potDoel ? "gehaald" : eur(c.potDoel - c.potTotaal) + " te gaan"} />}
          </Panel>

          <Panel kicker="Prognose" title="Kasstroom tot eind 2028" wide>
            <div className="ledger">
              <div className="lh">
                <span>maand</span><span>in</span><span>uit</span><span>over</span><span>saldo</span>
              </div>
              {c.ledger.map((r, i) => (
                <div className={"lr" + (r.posten.includes("teruggaaf") || r.posten.includes("aanslag") ? " hi" : "")} key={i}>
                  <span className="lm">{MONTHS[r.m - 1]} <em>{String(r.jaar).slice(2)}</em></span>
                  <span className="num">{eur(r.inkomen)}</span>
                  <span className="num">{eur(-r.uitgaven)}</span>
                  <span className={"num " + (r.netto >= 0 ? "t-good" : "t-flag")}>{eur(r.netto)}</span>
                  <span className="num strong">{eur(r.saldo)}</span>
                </div>
              ))}
            </div>
            <Note>
              Elke maart staat de teruggaaf of aanslag over het jaar ervoor in de kasstroom, en elke mei het
              vakantiegeld dat het jaar ervoor is opgebouwd — als je dat op "in mei" hebt staan.
            </Note>
            <Note tone="flag">
              De zzp-inkomsten staan gelijkmatig over de maanden verdeeld. In werkelijkheid factureer je met pieken,
              dus een individuele maand kan afwijken — de trend klopt, de exacte maandstand niet.
            </Note>
          </Panel>

          <Panel kicker="Uitkomst" title="Waar sta je eind 2028">
            <Line k="Spaarsaldo" v={eur(c.eindSaldo)} strong tone={c.eindSaldo >= 0 ? "good" : "flag"} />
            <Line k="Gemiddeld per maand opzij (2027)" v={eur(c.spaarruimte, 2)} indent />
            <Line k="Groei t.o.v. nu" v={eur(c.eindSaldo - c.potTotaal)} indent tone={c.eindSaldo - c.potTotaal >= 0 ? "good" : "flag"} />
          </Panel>
        </>
  );
}
