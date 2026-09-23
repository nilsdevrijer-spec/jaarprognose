import React from "react";
import { MONTHS } from "../engine/format.js";
import { vandaag } from "../utils/date.js";

export default function YearStrip({ y, c, jaar }) {
  const { jaar: huidigJaar, maand: huidigeMaand } = vandaag();
  const now = jaar === huidigJaar ? huidigeMaand : jaar < huidigJaar ? 12 : 0;
  return (
    <div className="strip">
      {MONTHS.map((m, i) => {
        const mm = i + 1;
        const loon = c.maanden > 0 && mm >= c.start && mm <= c.eind;
        const past = mm <= now;
        return (
          <div key={m} className={"cell" + (loon ? " loon" : "") + (past ? " past" : "") + (mm === now ? " now" : "")}>
            <span className="cm">{m}</span>
            <span className="cb" />
          </div>
        );
      })}
      <div className="strip-legend">
        <span><i className="sw zzp" /> zzp</span>
        <span><i className="sw both" /> zzp + loondienst</span>
        <span><i className="sw nowd" /> vandaag</span>
      </div>
    </div>
  );
}
