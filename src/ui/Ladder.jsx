import React from "react";
import { pct } from "../engine/format.js";
import { marginal } from "../engine/params.js";

export default function Ladder({ c }) {
  const W = 720, H = 190, pad = { l: 46, r: 16, t: 16, b: 30 };
  const xMax = 60000;
  const x = (v) => pad.l + (v / xMax) * (W - pad.l - pad.r);
  const y = (v) => H - pad.b - (v / 0.55) * (H - pad.t - pad.b);
  const pts = [];
  /* de arbeidskorting rekent over arbeidsinkomen; bij zzp ligt dat boven box 1 */
  const extra = c.arbeidsinkomen - c.box1;
  for (let v = 500; v <= xMax; v += 500) pts.push([x(v), y(marginal(v, c.P, 100, v + extra))]);
  const path = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const marks = [
    { v: c.P.ahkStart, l: "AHK-drempel" },
    { v: c.P.brackets[0].upto, l: "schijf 2" },
    { v: c.P.akTopStart - extra, l: "AK-afbouw" },
  ];
  return (
    <div className="ladder">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img"
        aria-label="Marginaal tarief per inkomensniveau met je huidige positie">
        {[0.1, 0.2, 0.3, 0.4, 0.5].map((g) => (
          <g key={g}>
            <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} className="grid" />
            <text x={pad.l - 8} y={y(g) + 4} className="axis" textAnchor="end">{Math.round(g * 100)}%</text>
          </g>
        ))}
        {marks.map((m) => (
          <g key={m.v}>
            <line x1={x(m.v)} x2={x(m.v)} y1={pad.t} y2={H - pad.b} className="mark" />
            <text x={x(m.v) + 4} y={pad.t + 10} className="marklabel">{m.l}</text>
          </g>
        ))}
        <path d={path} className="curve" />
        <line x1={x(c.box1)} x2={x(c.box1)} y1={pad.t} y2={H - pad.b} className="you" />
        <circle cx={x(c.box1)} cy={y(c.marginaal)} r="5" className="youdot" />
        <text x={x(c.box1)} y={H - pad.b + 20} className="youlabel" textAnchor="middle">
          jij · {pct(c.marginaal)}
        </text>
        {[0, 20000, 40000, 60000].map((v) => (
          <text key={v} x={x(v)} y={H - 6} className="axis" textAnchor="middle">
            {v / 1000}k
          </text>
        ))}
      </svg>
    </div>
  );
}
