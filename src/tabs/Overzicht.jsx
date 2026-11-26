import React from "react";
import { Line, Panel, Note } from "../ui/primitives.jsx";
import { eur, pct } from "../engine/format.js";
import Ladder from "../ui/Ladder.jsx";

export default function Overzicht({ s, setS, c, y, P, Y, up, upY, upParam, setLasten, copyYear }) {
  return (
    <>
          <Panel kicker="Opbouw" title="Van omzet naar aanslag">
            <Line k="Omzet zzp (ex btw)" v={eur(c.omzet, 2)} />
            <Line k="Zakelijke kosten (ex btw)" v={eur(-c.kosten, 2)} indent />
            <Line k="Winst uit onderneming" v={eur(c.winst, 2)} strong />
            <Line k="Mkb-winstvrijstelling 12,7%" v={eur(-c.mkb, 2)} indent />
            <Line k="Belastbare winst" v={eur(c.belastbareWinst, 2)} strong />
            <Line k={`Loondienst (${c.maanden} mnd × ${eur(y.job.gross)})`} v={eur(c.basisloon)} />
            {c.vakantiegeldInJaar > 0 && <Line k="Vakantiegeld" v={eur(c.vakantiegeldInJaar)} indent />}
            {c.vakantiegeldVorigJaar > 0 && <Line k={`Vakantiegeld over ${+Y - 1} (mei)`} v={eur(c.vakantiegeldVorigJaar)} indent />}
            {c.dertiende > 0 && <Line k="13e maand" v={eur(c.dertiende)} indent />}
            {c.wdInJaar > 0 && <Line k="Winstdeling" v={eur(c.wdInJaar)} indent />}
            {c.bonusTotaal > 0 && <Line k="Bonussen" v={eur(c.bonusTotaal)} indent />}
            <Line k="Box 1-inkomen" v={eur(c.box1, 2)} strong />
            <div className="rule" />
            <Line k="Heffing over box 1" v={eur(c.heffing, 2)} />
            <Line k="Algemene heffingskorting" v={eur(-c.AHK, 2)} indent />
            <Line k="Arbeidskorting" v={eur(-c.AK, 2)} indent />
            <Line k="Verschuldigde inkomstenbelasting" v={eur(c.verschuldigd, 2)} strong />
            <Line k="Al ingehouden via loonstrook" v={eur(-c.ingehouden, 2)} indent />
            <Line
              k={c.saldo >= 0 ? "Teruggaaf" : "Te betalen bij aanslag"}
              v={eur(Math.abs(c.saldo), 2)}
              strong
              tone={c.saldo >= 0 ? "good" : "flag"}
            />
          </Panel>

          <Panel kicker="Maandelijks" title="Wat er binnenkomt en weggaat">
            <Line k="Netto loon per maand" v={eur(c.nettoLoonMaand, 2)} note={`bruto ${eur(c.brutoPerMaand)}${c.vakantiegeldInJaar > 0 ? " incl. vakantiegeld" : ""} − ${eur(c.whMaand, 2)} loonheffing${c.nettoInhouding > 0 ? ` − ${eur(c.nettoInhouding, 2)} inhoudingen` : ""}`} />
            <Line k="Vaste lasten" v={eur(-c.lastenMaand, 2)} />
            <Line k="Studieschuld" v={eur(-c.duoMaand, 2)} />
            <Line k="Ruimte per maand (2027, zonder zzp)" v={eur(c.spaarruimte, 2)} strong tone={c.spaarruimte >= 0 ? "good" : "flag"} />
            {c.lastenMaand === 0 && (
              <Note tone="flag">Vul je vaste lasten in — zonder die cijfers zegt de spaarprognose niets.</Note>
            )}
          </Panel>

          <Panel kicker="Signaal" title="Je positie op de belastingcurve" wide>
            <Ladder c={c} />
            <Note>
              Het marginale tarief is wat de <em>volgende</em> euro kost, niet wat je gemiddeld betaalt. De sprongen
              zijn geen belastingschijven maar heffingskortingen die afbouwen. Je gemiddelde druk is nu{" "}
              {pct(c.effectief)}; de volgende euro kost {pct(c.marginaal)}.
            </Note>
            {c.drempelRuimte > 0 ? (
              <Note tone="flag">
                Nog {eur(c.drempelRuimte)} box 1-inkomen tot de drempel van {eur(P.ahkStart)}, waar de algemene
                heffingskorting begint af te bouwen. Dat is ongeveer{" "}
                {eur(c.drempelRuimte / (1 - P.mkbVrijstelling))} extra zzp-winst. Daarboven stijgt je marginale tarief.
              </Note>
            ) : (
              <Note>
                Je zit {eur(-c.drempelRuimte)} boven de AHK-drempel
                {c.AHK > 0 ? `; die korting bouwt af met ${pct(P.ahkTaper, 3)} van elke euro daarboven.` : "; die korting is volledig afgebouwd."}
                {c.bracketRuimte > 0 && ` Nog ${eur(c.bracketRuimte)} tot schijf 2 (${pct(P.brackets[1].rate, 2)}).`}
                {c.bracketRuimte <= 0 && c.box1 <= P.brackets[1].upto &&
                  ` Je zit in schijf 2 (${pct(P.brackets[1].rate, 2)}); nog ${eur(P.brackets[1].upto - c.box1)} tot schijf 3.`}
                {c.box1 > P.brackets[1].upto && ` Je zit in schijf 3 (${pct(P.brackets[2].rate, 2)}).`}
              </Note>
            )}
          </Panel>
        </>
  );
}
