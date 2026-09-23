import React from "react";
import { Field, Choice, Line, Panel, Note, LinkSlider } from "../ui/primitives.jsx";
import { eur, pct } from "../engine/format.js";

export default function Studieschuld({ s, setS, c }) {
  const setPart = (id, patch) =>
    setS((p) => ({ ...p, duo: { ...p.duo, parts: p.duo.parts.map((x) => (x.id === id ? { ...x, ...patch } : x)) } }));
  const addPart = () =>
    setS((p) => ({
      ...p,
      duo: {
        ...p.duo,
        parts: [
          ...p.duo.parts,
          { id: Date.now(), label: "Nieuw leningdeel", balance: 0, rate: 2.56, driver: "jaren", years: 35, monthly: 0, total: 0 },
        ],
      },
    }));
  const delPart = (id) =>
    setS((p) => ({ ...p, duo: { ...p.duo, parts: p.duo.parts.filter((x) => x.id !== id) } }));

  const d = c.duo;
  const gevuld = d.parts.filter((p) => p.balance > 0);

  return (
    <>
      <Panel kicker="DUO" title="Je leningdelen" wide>
        <Note>
          Een studieschuld bestaat vaak uit meerdere delen met elk een eigen rente en looptijd. Die delen zijn aparte
          overeenkomsten en worden apart geïncasseerd, dus ze worden hier ook apart doorgerekend. Eén gemiddelde rente
          over het geheel zou zowel het maandbedrag als de rente-optelsom verkeerd zetten.
        </Note>
        <div className="rule" />
        {d.parts.map((sp) => {
          const raw = s.duo.parts.find((x) => x.id === sp.id);
          return (
            <div className="deel" key={sp.id}>
              <div className="deel-h">
                <input
                  className="lastlabel"
                  value={raw.label}
                  onChange={(e) => setPart(sp.id, { label: e.target.value })}
                  aria-label="Naam van het leningdeel"
                />
                <span className="num deel-sum">{sp.balance > 0 ? eur(sp.monthly, 2) + " p/m" : "leeg"}</span>
                <button className="del" onClick={() => delPart(sp.id)} aria-label="Leningdeel verwijderen">
                  ×
                </button>
              </div>
              <div className="grid2">
                <Field label="Restschuld" prefix="€" value={raw.balance} onChange={(v) => setPart(sp.id, { balance: v })} step={500} />
                <Field label="Rente" suffix="%" value={raw.rate} onChange={(v) => setPart(sp.id, { rate: v })} step={0.01} hint="Per deel verschillend — staat op Mijn DUO" />
              </div>

              {sp.balance > 0 && (
                <>
                  <LinkSlider
                    label="Jaren af te betalen"
                    active={raw.driver === "jaren"}
                    value={sp.months / 12}
                    display={sp.ok ? (sp.months / 12).toLocaleString("nl-NL", { maximumFractionDigits: 1 }) + " jaar" : "—"}
                    min={1}
                    max={35}
                    step={0.5}
                    onChange={(v) => setPart(sp.id, { driver: "jaren", years: v })}
                  />
                  <LinkSlider
                    label="Maandbedrag"
                    active={raw.driver === "maand"}
                    value={sp.ok ? sp.monthly : (sp.minPay || 0) * 1.5}
                    display={sp.ok ? eur(sp.monthly, 2) : "te laag"}
                    min={Math.ceil((sp.minPay || 0) + 1)}
                    max={Math.max(50, Math.ceil(sp.balance / 12))}
                    step={1}
                    onChange={(v) => setPart(sp.id, { driver: "maand", monthly: v })}
                    hint={sp.minPay > 0 ? `Onder ${eur(sp.minPay, 2)} betaal je de rente niet eens — de schuld groeit dan` : undefined}
                  />
                  <LinkSlider
                    label="Totaal incl. rente"
                    active={raw.driver === "totaal"}
                    value={sp.ok ? sp.total : sp.balance * 1.2}
                    display={sp.ok ? eur(sp.total) : "—"}
                    min={Math.ceil(sp.balance) + 1}
                    max={Math.ceil(sp.balance * 2.5)}
                    step={100}
                    onChange={(v) => setPart(sp.id, { driver: "totaal", total: v })}
                  />
                  {sp.ok ? (
                    <div className="deel-out">
                      <Line k="Rente over de looptijd" v={eur(sp.interest)} tone="flag" indent
                        note={pct(sp.interest / sp.balance) + " van dit deel"} />
                      {sp.extra > 0 && (
                        <Line k={`Met ${eur(sp.extra)} extra per maand`} v={eur(sp.totalMetExtra)} indent
                          note={`${(sp.monthsSaved / 12).toFixed(1)} jaar korter · ${eur(sp.interestSaved)} minder rente`} />
                      )}
                    </div>
                  ) : (
                    <Note tone="flag">
                      {sp.reason === "telaag"
                        ? `Bij dit maandbedrag los je nooit af: de rente alleen is al ${eur(sp.minPay, 2)} per maand.`
                        : `Het totaal kan niet lager zijn dan de restschuld van ${eur(sp.balance)}.`}
                    </Note>
                  )}
                </>
              )}
            </div>
          );
        })}
        <button className="add" onClick={addPart}>+ Leningdeel toevoegen</button>
      </Panel>

      {gevuld.length > 0 && (
        <Panel kicker="Samen" title="Je hele studieschuld">
          {gevuld.map((sp) => (
            <Line key={sp.id} k={`${sp.label} · ${pct(sp.rate / 100, 2)}`} v={eur(sp.monthly, 2)} indent
              note={`${eur(sp.balance)} · ${(sp.months / 12).toFixed(1)} jaar`} />
          ))}
          <Line k="Restschuld totaal" v={eur(d.balance)} strong />
          <Line k="Maandbedrag totaal" v={eur(d.monthly, 2)} strong />
          <Line k="Totaal te betalen" v={eur(d.total)} />
          <Line k="Waarvan rente" v={eur(d.interest)} indent tone="flag" />
          <Line k="Langste looptijd" v={d.years.toLocaleString("nl-NL", { maximumFractionDigits: 1 }) + " jaar"} indent />
          {gevuld.length > 1 && (
            <Line k="Gewogen gemiddelde rente" v={pct(d.avgRate / 100, 2)} indent note="alleen ter informatie — er wordt per deel gerekend" />
          )}
        </Panel>
      )}

      {c.duoMaand > 0 && (
        <Panel kicker="Doorwerking" title="Wat de schuld je elders kost">
          <Line k="Minder hypotheekruimte" v={eur(-c.duoKost)} tone="flag" />
          <Line k="Minder spaarruimte per jaar" v={eur(-c.duoMaand * 12)} tone="flag" />
          <Note>
            Een studieschuld verlaagt je maximale hypotheek omdat de maandlast van je toegestane woonlast afgaat. Extra
            aflossen verhoogt je leenruimte met ongeveer {eur((c.duoKost / Math.max(1, d.balance)) * 1000)} per € 1.000
            die je aflost.
          </Note>
          <Note>
            DUO past daarnaast een draagkrachttoets toe: verdien je weinig, dan wordt je termijnbedrag verlaagd en
            schuift de rest door. Zolang je inkomen boven de draagkrachtvrije voet ligt, betaal je de volledige
            annuïteit. Neem de bedragen van Mijn DUO over als je zeker wilt zijn.
          </Note>
        </Panel>
      )}

      {gevuld.length > 0 && (
        <Panel kicker="Versneld aflossen" title="Waar zet je een extra euro neer?" wide>
          <Field label="Extra aflossing per maand" prefix="€" value={s.duo.extra} onChange={(v) => setS((p) => ({ ...p, duo: { ...p.duo, extra: Math.max(0, v) } }))} step={25} width={280} />
          {gevuld.length > 1 && (
            <Choice
              label="Waar gaat die extra naartoe"
              value={s.duo.extraTarget === "auto" ? "auto" : String(s.duo.extraTarget)}
              onChange={(v) => setS((p) => ({ ...p, duo: { ...p.duo, extraTarget: v === "auto" ? "auto" : Number(v) } }))}
              options={[{ v: "auto", l: "meeste besparing" }, ...gevuld.map((p) => ({ v: String(p.id), l: p.label }))]}
            />
          )}
          {+s.duo.extra > 0 && d.interestSaved > 0 && (
            <>
              <div className="rule" />
              <Line k="Gaat naar" v={gevuld.find((p) => p.id === d.targetId)?.label || "—"} strong />
              <Line k="Bespaarde rente" v={eur(d.interestSaved)} strong tone="good" />
              <Line k="Nieuwe maandlast" v={eur(d.monthly, 2)} indent />
              {gevuld.length > 1 && (
                <>
                  <div className="rule" />
                  <div className="kicker">Wat de alternatieven opleveren</div>
                  {d.alternatieven.map((a) => (
                    <Line key={a.id} k={`${a.label} · ${pct(a.rate / 100, 2)}`} v={eur(a.interestSaved)} indent
                      tone={a.id === d.targetId ? "good" : undefined} />
                  ))}
                  <Note>
                    De hoogste rente is niet altijd het beste doelwit. Een deel met een lagere rente maar een veel
                    langere looptijd kan meer rente uitsparen, simpelweg omdat de rente daar langer doorloopt. De app
                    rekent beide door in plaats van de vuistregel te volgen.
                  </Note>
                </>
              )}
            </>
          )}
          <Note tone="flag">
            Dit is een rekensom over rente, geen advies over wat je met je geld moet doen. Extra aflossen kost direct
            spaargeld dat je bij een woningaankoop als eigen geld nodig hebt, en DUO-rente is historisch laag vergeleken
            met andere schulden. Wat in jouw situatie verstandig is, hangt af van meer dan deze bedragen.
          </Note>
        </Panel>
      )}
    </>
  );
}
