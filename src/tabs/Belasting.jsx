import React from "react";
import { Field, Line, Panel, Note } from "../ui/primitives.jsx";
import { eur, pct } from "../engine/format.js";
import { ak } from "../engine/params.js";

/* De uitleg volgt de cijfers: noem alleen oorzaken die in dit jaar spelen. */
function uitleg(c) {
  if (Math.abs(c.saldo) < 1) {
    return "Wat er is ingehouden is gelijk aan wat je verschuldigd bent: volgens deze cijfers krijg je niets terug en hoef je niets bij te betalen.";
  }
  if (c.saldo > 0) {
    const delen = ["Er is meer ingehouden of vooruitbetaald dan je uiteindelijk verschuldigd bent."];
    if (c.maanden > 0 && c.maanden < 12 && c.whMaand * 12 > 0 && c.jaarloonAanname > c.basisloon + c.vakantiegeldInJaar) {
      delen.push(`De witte tabel veronderstelt een heel jaar salaris, terwijl je er ${c.maanden} ${c.maanden === 1 ? "maand" : "maanden"} werkt.`);
    }
    if (c.winst > 0) delen.push("Op je zzp-winst wordt niets ingehouden; die eet een deel van het overschot op.");
    return delen.join(" ");
  }
  const oorzaak = c.winst > 0 ? " Op zzp-winst zit geen voorheffing." : "";
  return `Er wordt minder ingehouden dan je verschuldigd bent.${oorzaak} Zet dit bedrag opzij of vraag een voorlopige aanslag aan om het te spreiden.`;
}

export default function Belasting({ s, setS, c, y, P, Y, up, upY, upParam, setLasten, copyYear }) {
  return (
    <>
          <Panel kicker={"Aanslag " + Y} title="Volledige berekening">
            <Line k="Belastbare winst" v={eur(c.belastbareWinst, 2)} />
            <Line k="Loon" v={eur(c.loon, 2)} />
            <Line k="Box 1-inkomen" v={eur(c.box1, 2)} strong />
            <div className="rule" />
            {P.brackets.map((b, i) => {
              const prev = i === 0 ? 0 : P.brackets[i - 1].upto;
              const inBand = Math.max(0, Math.min(c.box1, b.upto) - prev);
              if (inBand <= 0) return null;
              return <Line key={i} k={`Schijf ${i + 1} · ${pct(b.rate, 2)} over ${eur(inBand)}`} v={eur(inBand * b.rate, 2)} indent />;
            })}
            <Line k="Heffing" v={eur(c.heffing, 2)} strong />
            <Line k="Algemene heffingskorting" v={eur(-c.AHK, 2)} indent note={c.box1 <= P.ahkStart ? "volledig" : `afgebouwd met ${eur(P.ahkMax - c.AHK, 2)}`} />
            <Line k="Arbeidskorting" v={eur(-c.AK, 2)} indent note={`${c.arbeidsinkomen <= P.akTopStart ? "in opbouw" : "in afbouw"} · over ${eur(c.arbeidsinkomen)} arbeidsinkomen`} />
            <Line k="Verschuldigd" v={eur(c.verschuldigd, 2)} strong />
          </Panel>

          <Panel kicker="Voorheffing" title="Wat er al is ingehouden">
            <Field label="Al betaalde voorlopige aanslag" prefix="€" value={y.job.voorlopigeAanslag} onChange={(v) => upY("job", "voorlopigeAanslag", v)} step={100} hint="Termijnbedragen die je dit jaar al aan de Belastingdienst hebt overgemaakt" width={320} />
            <div className="rule" />
            <Line k={`Loonheffing (${c.maanden} × ${eur(c.whMaand, 2)})`} v={eur(c.inhoudingLoon, 2)} />
            {c.bijzonderLoon > 0 && <Line k={`Bijzonder tarief ${pct(c.bijzonderTarief)} over ${eur(c.bijzonderLoon, 2)}`} v={eur(c.inhoudingBijzonder, 2)} />}
            {+y.job.voorlopigeAanslag > 0 && <Line k="Voorlopige aanslag" v={eur(+y.job.voorlopigeAanslag, 2)} />}
            <Line k="Totaal ingehouden" v={eur(c.ingehouden, 2)} strong />
            <Line k="Verschuldigd" v={eur(-c.verschuldigd, 2)} indent />
            <Line k={c.saldo >= 0 ? "Teruggaaf" : "Bijbetalen"} v={eur(Math.abs(c.saldo), 2)} strong tone={c.saldo >= 0 ? "good" : "flag"} />
            <Note>{uitleg(c)}</Note>
          </Panel>

          <Panel kicker="Referentie" title={"Parameters " + Y}>
            <Line k={`Schijf 1 · tot ${eur(P.brackets[0].upto)}`} v={pct(P.brackets[0].rate, 2)} />
            <Line k={`Schijf 2 · tot ${eur(P.brackets[1].upto)}`} v={pct(P.brackets[1].rate, 2)} />
            <Line k="Schijf 3" v={pct(P.brackets[2].rate, 2)} />
            <Line k="Algemene heffingskorting max" v={eur(P.ahkMax)} />
            <Line k="Afbouw vanaf" v={eur(P.ahkStart) + " · " + pct(P.ahkTaper, 3)} indent />
            <Line k="Arbeidskorting max" v={eur(ak(P.akTopStart, P))} />
            <Line k="Afbouw vanaf" v={eur(P.akTopStart) + " · " + pct(-P.akBands[P.akBands.length - 1].rate, 3)} indent />
            <Line k="Mkb-winstvrijstelling" v={pct(P.mkbVrijstelling, 2)} />
          </Panel>
        </>
  );
}
