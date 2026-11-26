import React from "react";
import { Field, Choice, Toggle, Line, Panel, Note } from "../ui/primitives.jsx";
import { eur, pct, MONTHS } from "../engine/format.js";
import { marginal, YEARS } from "../engine/params.js";
import { bonusJaarTotaal, bonusStart, bonusEind, bonusAantalMaanden } from "../rules/bonus.js";

export default function Inkomen({ s, setS, c, y, P, Y, up, upY, upParam, setLasten, setBonussen, copyYear }) {
  return (
    <>
          <Panel kicker={"Zzp · " + Y} title="Omzet, kosten en uren">
            <div className="grid2">
              <Field label="Omzet gerealiseerd (ex btw)" prefix="€" value={y.zzp.realisedRevenue} onChange={(v) => upY("zzp", "realisedRevenue", v)} step={100} hint="t/m nu gefactureerd" />
              <Field label="Omzet verwacht t/m dec" prefix="€" value={y.zzp.forecastRevenue} onChange={(v) => upY("zzp", "forecastRevenue", v)} step={250} />
              <Field label="Kosten gerealiseerd (ex btw)" prefix="€" value={y.zzp.realisedCosts} onChange={(v) => upY("zzp", "realisedCosts", v)} step={50} />
              <Field label="Kosten verwacht t/m dec" prefix="€" value={y.zzp.forecastCosts} onChange={(v) => upY("zzp", "forecastCosts", v)} step={50} />
              <Field label="Uren gerealiseerd" suffix="u" value={y.zzp.realisedHours} onChange={(v) => upY("zzp", "realisedHours", v)} step={5} />
              <Field label="Uren verwacht" suffix="u" value={y.zzp.forecastHours} onChange={(v) => upY("zzp", "forecastHours", v)} step={5} />
            </div>
            <div className="rule" />
            <Line k="Winst uit onderneming" v={eur(c.winst, 2)} strong />
            <Line k="Gemiddeld uurtarief" v={eur(c.uurtarief, 2)} indent />
          </Panel>

          <Panel kicker={"Loondienst · " + Y} title="Salaris en emolumenten">
            <div className="grid2">
              <Field label="Brutosalaris per maand" prefix="€" value={y.job.gross} onChange={(v) => upY("job", "gross", v)} step={50} />
              <Field label="Startmaand" value={y.job.startMonth} onChange={(v) => upY("job", "startMonth", Math.max(1, Math.min(13, v)))} step={1} hint={y.job.startMonth <= 12 ? MONTHS[y.job.startMonth - 1] + " · " + c.maanden + " maanden in " + Y : "niet in " + Y} />
              <Field label="Laatste maand" value={y.job.endMonth} onChange={(v) => upY("job", "endMonth", Math.max(1, Math.min(12, v)))} step={1} hint={MONTHS[Math.max(0, Math.min(11, y.job.endMonth - 1))] + " · 12 = heel jaar in dienst"} />
              <Field label="Vakantiegeld" suffix="%" value={y.job.vakantiegeldPct} onChange={(v) => upY("job", "vakantiegeldPct", v)} step={0.5} />
              <Field label="Netto inhoudingen per maand" prefix="€" value={y.job.nettoInhouding} onChange={(v) => upY("job", "nettoInhouding", v)} step={1} hint="Naast loonheffing, bv. premie WGA-Whk op je loonstrook" />
            </div>
            <Choice label="Vakantiegeld uitbetaald" value={y.job.vakantiegeldTiming} onChange={(v) => upY("job", "vakantiegeldTiming", v)} options={[{ v: "may", l: "in mei (volgend jaar)" }, { v: "monthly", l: "maandelijks" }]} />
            <Toggle label="13e maand" value={y.job.dertiende} onChange={(v) => upY("job", "dertiende", v)} />
            <Toggle label="Loonheffingskorting toepassen" value={y.job.loonheffingskorting} onChange={(v) => upY("job", "loonheffingskorting", v)} hint="Bij één werkgever: altijd aanzetten. Scheelt geen belasting, wel voorschot." />
            <Choice label="Hoe rekent de werkgever" value={y.job.whMethod} onChange={(v) => upY("job", "whMethod", v)}
              options={[{ v: "annualised", l: "witte tabel (× 12)" }, { v: "actual", l: "werkelijk jaarloon" }]} />
            <Note>
              De witte tabel doet alsof je het hele jaar {eur(y.job.gross)} per maand verdient — een jaarloon van{" "}
              {eur(c.jaarloonAanname)}. Daardoor houdt je werkgever {eur(c.whMaand, 2)} per maand in. Zet dit op
              "werkelijk jaarloon" als je loonstrook een lager bedrag laat zien.
            </Note>
            <div className="rule" />
            <Line k={"Loon in " + Y} v={eur(c.loon, 2)} strong />
            <Line k="Loonheffing per maand" v={eur(c.whMaand, 2)} indent />
            <Line k="Netto per maand" v={eur(c.nettoLoonMaand, 2)} indent />
          </Panel>

          <Panel kicker={"Winstdeling · " + Y} title="Aandeel in de bedrijfswinst">
            <Toggle label="Winstdeling van toepassing" value={y.wd.enabled} onChange={(v) => upY("wd", "enabled", v)} />
            {y.wd.enabled && (
              <>
                <div className="grid2">
                  <Field label="Percentage" suffix="%" value={y.wd.pct} onChange={(v) => upY("wd", "pct", v)} step={0.5} />
                  <Field label={"Verwachte bedrijfswinst " + Y} prefix="€" value={y.wd.companyProfit} onChange={(v) => upY("wd", "companyProfit", v)} step={10000} />
                </div>
                <Toggle
                  label="Naar rato van gewerkte maanden"
                  value={y.wd.proRata}
                  onChange={(v) => upY("wd", "proRata", v)}
                  hint={y.wd.proRata ? `${c.wdMaanden}/12 van ${eur(c.wdVol)}` : `volledig jaarbedrag: ${eur(c.wdVol)}`}
                />
                {y.wd.proRata && (
                  <Field label="Maanden die meetellen" value={y.wd.monthsCounted} onChange={(v) => upY("wd", "monthsCounted", Math.max(0, Math.min(12, v)))} step={1} width={280}
                    hint={Y === "2026" ? "3 maanden: okt t/m dec" : "een vol jaar telt 12"} />
                )}
                <Choice label="Uitbetaling" value={y.wd.frequency} onChange={(v) => upY("wd", "frequency", v)}
                  options={[{ v: "jaar", l: "één keer per jaar" }, { v: "kwartaal", l: "per kwartaal" }]} />
                {y.wd.frequency === "jaar" && (
                  <Field label="Uitbetaalmaand" value={y.wd.payoutMonth} onChange={(v) => upY("wd", "payoutMonth", Math.max(1, Math.min(12, v)))} step={1} width={280}
                    hint={MONTHS[Math.max(0, Math.min(11, y.wd.payoutMonth - 1))]} />
                )}
                <div className="rule" />
                <Line k="Volledig jaarbedrag" v={eur(c.wdVol, 2)} />
                <Line k={`Bruto winstdeling ${Y}`} v={eur(c.wdBruto, 2)} strong />
                <Line k={`Inhouding bijzonder tarief ${pct(c.bijzonderTarief)}`} v={eur(-c.wdInJaar * c.bijzonderTarief, 2)} indent />
                <Line k="Netto op je rekening" v={eur(c.wdInJaar * (1 - c.bijzonderTarief), 2)} indent />
                {y.wd.frequency === "kwartaal" && (
                  <Line k="Per kwartaal netto" v={eur((c.wdInJaar * (1 - c.bijzonderTarief)) / 4, 2)} indent note="maart, juni, september, december" />
                )}
                <Note>
                  Elk jaar heeft hier zijn eigen invoer, omdat de situaties niet vergelijkbaar zijn: in 2026 werk je{" "}
                  {c.perYear["2026"].maanden} maanden en telt de winstdeling naar rato, in de jaren erna een vol jaar.
                  {" "}
                  Op dit moment staat{" "}
                  {YEARS.filter((k) => k !== Y)
                    .map((k) => `${k} op ${eur(c.perYear[k].wdBruto)}`)
                    .join(" en ")}
                  .
                </Note>
                <Note>
                  Het bijzonder tarief is een voorschot, geen eindafrekening. In je aangifte kost deze winstdeling
                  werkelijk {pct(marginal(c.box1 - c.wdInJaar, P, 100, c.arbeidsinkomen - c.wdInJaar))} — het verschil krijg je terug.
                </Note>
                <Note tone="flag">
                  Of de winstdeling werkelijk naar rato gaat, staat of valt met je contract. Bij een volledige
                  jaaruitkering over 2026 zou het {eur(c.wdVol)} zijn in plaats van {eur(c.wdBruto)}.
                </Note>
              </>
            )}
          </Panel>

          <Panel kicker={"Bonussen · " + Y} title="Losse bonussen">
            <Note>
              Bruto bedrag per bonus. Een bonus telt als bijzonder loon: hij valt in je box 1-inkomen en de werkgever
              houdt er het bijzonder tarief op in, net als bij de winstdeling. In de kasstroom komt hij netto binnen.
              Kies "eenmalig" voor één uitbetaling, of "per maand" om hem elke maand te laten doorlopen, van de
              gekozen maand t/m een eindmaand (standaard december).
            </Note>
            <div className="rule" />
            {(y.bonussen || []).length > 0 && (
              <div className="pot-h">
                <span>bonus</span>
                <span>(vanaf) maand</span>
                <span>bruto</span>
                <span />
              </div>
            )}
            {(y.bonussen || []).map((b, i) => {
              const setB = (patch) => setBonussen((L) => L.map((x, j) => (j === i ? { ...x, ...patch } : x)));
              return (
                <div className="potrow" key={b.id}>
                  <input className="lastlabel" value={b.label} onChange={(e) => setB({ label: e.target.value })} />
                  <span className="lastin">
                    <input type="number" value={b.month} step={1} onFocus={(e) => e.target.select()}
                      onChange={(e) => setB({ month: Math.max(1, Math.min(12, e.target.value === "" ? 1 : parseInt(e.target.value, 10))) })} />
                  </span>
                  <span className="lastin">
                    <em>€</em>
                    <input type="number" value={b.amount} step={100} onFocus={(e) => e.target.select()}
                      onChange={(e) => setB({ amount: e.target.value === "" ? 0 : parseFloat(e.target.value) })} />
                  </span>
                  <button className="del" onClick={() => setBonussen((L) => L.filter((_, j) => j !== i))} aria-label="Bonus verwijderen">
                    ×
                  </button>
                  <span className="field-h" style={{ gridColumn: "1 / -1", margin: 0, display: "flex", alignItems: "center", gap: ".6rem" }}>
                    <button className={"sharebtn" + (b.recurring ? " on" : "")} onClick={() => setB({ recurring: !b.recurring })}
                      title="Wisselen tussen eenmalig en elke maand">
                      {b.recurring ? "per maand" : "eenmalig"}
                    </button>
                    {b.recurring && (
                      <span style={{ display: "flex", alignItems: "center", gap: ".35rem" }}>
                        t/m
                        <span className="lastin" style={{ width: 56 }}>
                          <input type="number" value={bonusEind(b)} step={1} onFocus={(e) => e.target.select()}
                            onChange={(e) => setB({ endMonth: Math.max(1, Math.min(12, e.target.value === "" ? 12 : parseInt(e.target.value, 10))) })} />
                        </span>
                      </span>
                    )}
                    <span>
                      {b.recurring
                        ? `${MONTHS[bonusStart(b) - 1]} t/m ${MONTHS[bonusEind(b) - 1]} · ${bonusAantalMaanden(b)} × ${eur(+b.amount || 0)} = ${eur(bonusJaarTotaal(b))} bruto`
                        : `${MONTHS[bonusStart(b) - 1]} · netto ongeveer ${eur((+b.amount || 0) * (1 - c.bijzonderTarief))}`}
                    </span>
                  </span>
                </div>
              );
            })}
            <button className="add" onClick={() => setBonussen((L) => [...L, { id: Date.now(), label: "Bonus", month: 12, amount: 0 }])}>
              + Bonus toevoegen
            </button>
            {c.bonusTotaal > 0 && (
              <>
                <div className="rule" />
                <Line k={`Bonussen ${Y} (bruto)`} v={eur(c.bonusTotaal, 2)} strong />
                <Line k={`Inhouding bijzonder tarief ${pct(c.bijzonderTarief)}`} v={eur(-c.bonusTotaal * c.bijzonderTarief, 2)} indent />
                <Line k="Netto op je rekening" v={eur(c.bonusTotaal * (1 - c.bijzonderTarief), 2)} indent />
              </>
            )}
          </Panel>
        </>
  );
}
