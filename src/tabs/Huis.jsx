import React from "react";
import { Field, Choice, Toggle, Line, Panel, Note } from "../ui/primitives.jsx";
import { eur, MONTHS } from "../engine/format.js";

export default function Huis({ s, setS, c, y, P, Y, up, upY, upParam, setLasten, copyYear }) {
  return (
    <>
          <Panel kicker="Inkomen" title="Wie brengt wat in" wide>
            <Note>
              Getoetst wordt op 2027, je eerste volle jaar loondienst. Geldverstrekkers kijken naar een vol jaar, niet
              naar het gebroken jaar 2026.
            </Note>
            <div className="rule" />
            <Line k="Jouw jaarsalaris incl. vakantiegeld" v={eur(c.jouwToets)} />
            {c.zzpMee > 0 && <Line k="Zzp-winst meegeteld" v={eur(c.zzpMee)} indent />}
            <div className="rule" />
            <Toggle
              label="Partnerinkomen meetellen"
              value={s.huis.partnerEnabled}
              onChange={(v) => up("huis", "partnerEnabled", v)}
              hint="Alleen als jullie samen de hypotheek aanvragen"
            />
            {s.huis.partnerEnabled && (
              <>
                <div className="grid2">
                  <Field label="Bruto jaarsalaris partner" prefix="€" value={s.huis.partnerIncome} onChange={(v) => up("huis", "partnerIncome", v)} step={1000} hint="Exclusief vakantiegeld" />
                  <Field label="Studieschuld partner per maand" prefix="€" value={s.huis.partnerDuo} onChange={(v) => up("huis", "partnerDuo", v)} step={10} hint="Telt net als die van jou van de woonlast af" />
                </div>
                <Toggle label="Vakantiegeld partner meetellen (8%)" value={s.huis.partnerVakantiegeld} onChange={(v) => up("huis", "partnerVakantiegeld", v)} />
                <div className="rule" />
                <Line k="Toetsinkomen partner" v={eur(c.partnerToets)} />
              </>
            )}
            <Line k="Gezamenlijk toetsinkomen" v={eur(c.toetsInkomen)} strong />
            {s.huis.partnerEnabled && c.partnerWinst > 0 && (
              <Note>
                Het partnerinkomen levert ongeveer <strong>{eur(c.partnerWinst)}</strong> extra leenruimte op. Let op:
                geldverstrekkers tellen twee inkomens niet zomaar op. Ze bepalen het woonlastpercentage op het
                gezamenlijke toetsinkomen, waarbij het laagste inkomen meestal maar deels meetelt. Dit is dus een
                bovengrens, geen toezegging.
              </Note>
            )}
          </Panel>

          <Panel kicker="Leencapaciteit" title="Indicatie maximale hypotheek">
            <div className="grid2">
              <Field label="Hypotheekrente" suffix="%" value={s.huis.mortgageRate} onChange={(v) => up("huis", "mortgageRate", v)} step={0.1} />
              <Field label="Woonlastpercentage" suffix="%" value={s.huis.lastPct} onChange={(v) => up("huis", "lastPct", v)} step={1} hint="Nibud-norm, ruwweg 22–30% afhankelijk van inkomen en rente" />
              <Field label="Zzp-winst meetellen" suffix="%" value={s.huis.countZzp} onChange={(v) => up("huis", "countZzp", v)} step={10} hint="0% in je eerste jaar loondienst; geldverstrekkers willen 1–3 jaar cijfers" />
            </div>
            <div className="rule" />
            <Line k="Toetsinkomen" v={eur(c.toetsInkomen)} note={s.huis.partnerEnabled ? "jij + partner" : "alleen jij"} />
            <Line k="Maximale woonlast per maand" v={eur(c.maxWoonlast, 2)} indent />
            <Line k="Af: studieschuld" v={eur(-c.schuldLast, 2)} indent note={s.huis.partnerEnabled && +s.huis.partnerDuo > 0 ? "jij + partner" : undefined} />
            <Line k="Maximale hypotheek" v={eur(c.maxHypotheek)} strong />
            {c.duoKost > 0 && <Line k="Gemist door studieschuld" v={eur(-c.duoKost)} indent tone="flag" />}
            <Line k="Bruto maandlast bij dat bedrag" v={eur(c.maandelijkseHypotheeklast, 2)} indent />
          </Panel>

          <Panel kicker="Aankoop" title="Wat je nodig hebt">
            <div className="grid2">
              <Field label="Beoogde koopprijs" prefix="€" value={s.huis.price} onChange={(v) => up("huis", "price", v)} step={5000} />
              <Field label="Kosten koper excl. overdrachtsbelasting" suffix="%" value={s.huis.kostenKoperPct} onChange={(v) => up("huis", "kostenKoperPct", v)} step={0.5} hint="Notaris, taxatie, makelaar, advies" />
            </div>
            <Choice label="Overdrachtsbelasting" value={s.huis.overdrachtsbelasting} onChange={(v) => up("huis", "overdrachtsbelasting", v)}
              options={[{ v: "starter", l: "startersvrijstelling 0%" }, { v: "eigen", l: "eigen woning 2%" }, { v: "belegging", l: "belegging 10,6%" }]} />
            <Field
              label="Daadwerkelijk aangeboden hypotheekbedrag"
              prefix="€"
              value={s.huis.actualOffer}
              onChange={(v) => up("huis", "actualOffer", v)}
              step={1000}
              hint="Laat op 0 staan om de berekende indicatie hierboven te gebruiken; vul een echte offerte in zodra je die hebt"
            />
            <div className="rule" />
            <Line k="Koopprijs" v={eur(+s.huis.price)} />
            <Line k="Kosten koper" v={eur(c.kostenKoper)} indent />
            <Line
              k="Maximale hypotheek"
              v={eur(-c.hypotheekVoorAankoop)}
              indent
              note={c.offerteIngevuld ? "op basis van je offerte" : "berekende indicatie"}
            />
            <Line
              k="Eigen geld nodig"
              v={eur(c.eigenGeldNodig)}
              strong
              tone={c.hypotheekVoorAankoop >= +s.huis.price ? "good" : "flag"}
            />
            <div className="rule" />
            {s.huis.partnerEnabled && (
              <>
                <div className="grid2">
                  <Field label="Spaargeld partner nu" prefix="€" value={s.huis.partnerSavings} onChange={(v) => up("huis", "partnerSavings", v)} step={500} />
                  <Field
                    label="Partner spaart per maand"
                    prefix="€"
                    value={s.huis.partnerSavingsPerMonth}
                    onChange={(v) => up("huis", "partnerSavingsPerMonth", v)}
                    step={50}
                    hint="Indicatie — een vast bedrag per maand, geen prognose zoals bij je eigen kasstroom"
                  />
                </div>
                <div className="rule" />
              </>
            )}
            <Line k="Spaargeld nu" v={eur(c.samenSpaargeldNu)} note={s.huis.partnerEnabled ? "jij + partner" : undefined} />
            <Line k="Spaarsaldo eind 2028" v={eur(c.samenEindSaldo)} indent note={s.huis.partnerEnabled ? "jij + partner" : undefined} />
            {c.maandenTotDoel ? (
              <Line k="Doel bereikt in" v={MONTHS[c.maandenTotDoel.m - 1] + " " + c.maandenTotDoel.jaar} strong tone="good" />
            ) : (
              <Line k="Doel bereikt" v="niet binnen deze prognose" strong tone="flag" />
            )}
            <Note>
              Dit is een indicatie, geen offerte. Geldverstrekkers rekenen met de Nibud-financieringslasttabellen die
              per inkomen én rentevaste periode verschillen, en met een jaarcontract willen ze meestal een
              intentieverklaring van je werkgever. Laat het narekenen door een hypotheekadviseur voordat je een bod doet.
              {s.huis.overdrachtsbelasting === "starter" && " De startersvrijstelling geldt alleen onder de 35 jaar, eenmalig, en tot een woningwaardegrens."}
            </Note>
          </Panel>
        </>
  );
}
