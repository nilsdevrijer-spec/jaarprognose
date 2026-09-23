/* Alle styling van de app. Het ontwerp is bewust giro-achtig: cijfers
   tabular uitgelijnd, dunne lijnen. Geist Sans is de hoofdletter overal
   (ook voor bedragen — tnum/lnum houdt de komma's uitgelijnd); Geist Mono
   is gereserveerd voor de kleine hoofdletter-kickers en veldlabels. */
export const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Geist+Mono:wght@100..900&display=swap');

.app{
  --paper:#F5F5FB; --panel:#FFFFFF; --ink:#1C1B2E; --muted:#6B6A85;
  --line:#E5E4F0; --line2:#F0EFF8; --accent:#4F46E5; --flag:#E11D48; --good:#059669;
  --accent2:#7C3AED; --info:#0EA5E9; --warn:#D97706;
  --mono:"Geist Mono", ui-monospace, monospace;
  --sans:"Geist", -apple-system, sans-serif;
  --tnum:"tnum" 1, "lnum" 1;
  --radius:8px; --radius-sm:5px;
  background:var(--paper); color:var(--ink); font-family:var(--sans);
  min-height:100%; padding:0 0 3rem; -webkit-font-smoothing:antialiased;
}
.app *{box-sizing:border-box}
.app :focus-visible{outline:2px solid var(--accent); outline-offset:2px}

.hdr{background:#FFFFFF; color:var(--ink); border-bottom:1px solid var(--line); padding:1.6rem 1.5rem 1.2rem}
.hdr-top{display:flex; justify-content:space-between; align-items:flex-start; gap:1rem}
.hdr h1{font-size:1.45rem; line-height:1.15; letter-spacing:-.025em; margin:.3rem 0 0; font-weight:650; max-width:22ch}
.kicker{font-family:var(--mono); font-size:.62rem; letter-spacing:.16em; text-transform:uppercase; color:var(--muted)}
.hdr .kicker{color:var(--accent)}
.save{font-family:var(--sans); font-size:.62rem; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); white-space:nowrap; padding-top:.3rem}

.strip{display:grid; grid-template-columns:repeat(12,1fr); gap:3px; margin:1.3rem 0 .5rem; position:relative}
.strip .cell{display:flex; flex-direction:column; gap:.35rem}
.strip .cm{font-family:var(--mono); font-size:.58rem; letter-spacing:.08em; text-transform:uppercase; color:var(--muted)}
.strip .cb{height:7px; background:#C7C4F5; border-radius:1px}
.strip .past .cb{opacity:.55}
.strip .loon .cb{background:#0EA5E9}
.strip .now .cb{box-shadow:inset 0 0 0 2px #1C1B2E}
.strip .now .cm{color:#1C1B2E}
.strip-legend{grid-column:1/-1; display:flex; gap:1.1rem; margin-top:.55rem; font-family:var(--mono); font-size:.58rem; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); flex-wrap:wrap}
.strip-legend span{display:flex; align-items:center; gap:.35rem}
.sw{width:12px; height:7px; display:inline-block; border-radius:1px}
.sw.zzp{background:#C7C4F5} .sw.both{background:#0EA5E9} .sw.nowd{background:#FFFFFF; box-shadow:inset 0 0 0 2px #1C1B2E}

.stats{display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:1px; background:var(--line); margin-top:1.1rem; border:1px solid var(--line); border-radius:var(--radius); overflow:hidden}
.stat{background:var(--panel); padding:.75rem .85rem; display:flex; flex-direction:column; gap:.15rem; border-top:2px solid var(--accent)}
.stat:nth-child(3n+2){border-top-color:var(--good)}
.stat:nth-child(3n){border-top-color:var(--accent2)}
.stat-l{font-family:var(--mono); font-size:.58rem; letter-spacing:.11em; text-transform:uppercase; color:var(--muted)}
.stat-v{font-family:var(--sans); font-size:1.22rem; font-weight:600; letter-spacing:-.02em; font-feature-settings:var(--tnum); color:var(--ink)}
.stat-s{font-family:var(--sans); font-size:.58rem; color:var(--muted); letter-spacing:.04em}
.stat-v.t-good{color:var(--good)} .stat-v.t-flag{color:var(--flag)}

.tabs{display:flex; gap:0; overflow-x:auto; background:var(--panel); padding:0 1.5rem; border-top:1px solid var(--line); scrollbar-width:none}
.tabs::-webkit-scrollbar{display:none}
.tabs button{background:none; border:0; border-bottom:2px solid transparent; color:var(--muted); font-family:var(--sans);
  font-size:.66rem; letter-spacing:.1em; text-transform:uppercase; padding:.75rem .8rem; cursor:pointer; white-space:nowrap}
.tabs button:hover{color:var(--ink)}
.tabs button.on{color:#1C1B2E; border-bottom-color:var(--accent)}

main{max-width:960px; margin:0 auto; padding:1.5rem 1rem; display:grid; grid-template-columns:repeat(2,1fr); gap:1rem; align-items:start}
@media (max-width:760px){ main{grid-template-columns:1fr; padding:1rem .75rem} .hdr{padding:1.2rem 1rem 1rem} .tabs{padding:0 .75rem} }
.panel{background:var(--panel); border:1px solid var(--line); padding:1.1rem 1.15rem 1.25rem; border-radius:var(--radius)}
.panel.wide{grid-column:1/-1}
@media (max-width:760px){ .panel.wide{grid-column:auto} }
.panel h2{font-size:1.02rem; letter-spacing:-.015em; margin:.25rem 0 .9rem; font-weight:640}

.line{display:flex; justify-content:space-between; align-items:baseline; gap:1rem; padding:.34rem 0; border-bottom:1px solid var(--line2)}
.line:last-of-type{border-bottom:0}
.line-k{font-size:.82rem; color:var(--ink)}
.line.indent .line-k{padding-left:.85rem; color:var(--muted); font-size:.78rem}
.line-n{display:block; font-family:var(--sans); font-size:.6rem; color:var(--muted); font-style:normal; letter-spacing:.03em; margin-top:.1rem; font-feature-settings:var(--tnum)}
.line-v{white-space:nowrap}
.num{font-family:var(--sans); font-feature-settings:var(--tnum); font-size:.84rem; letter-spacing:-.01em}
.line.strong{border-bottom:0; border-top:1px solid var(--ink); margin-top:.2rem; padding-top:.45rem}
.line.strong .line-k{font-weight:600; font-size:.84rem}
.line.strong .num{font-weight:650; font-size:.95rem}
.t-good{color:var(--good)} .t-flag{color:var(--flag)}
.rule{height:1px; background:var(--line); margin:.85rem 0}

.note{font-size:.775rem; line-height:1.5; color:var(--muted); margin:.85rem 0 0; padding-left:.7rem; border-left:2px solid var(--line)}
.note.n-flag{border-left-color:var(--flag); color:#7A4433}
.note strong{color:var(--ink)}
.note em{font-style:italic}

.field{display:block; margin-bottom:.75rem}
.field-l{display:block; font-family:var(--mono); font-size:.6rem; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); margin-bottom:.28rem}
.field-i{display:flex; align-items:center; border:1px solid var(--line); background:#fff; border-radius:var(--radius-sm)}
.field-i em{font-family:var(--sans); font-size:.78rem; color:var(--muted); font-style:normal; padding:0 .5rem}
.field-i input{flex:1; min-width:0; border:0; background:none; padding:.45rem .5rem; font-family:var(--sans);
  font-size:.86rem; font-feature-settings:var(--tnum); color:var(--ink); text-align:right}
.field-i input:focus{outline:none}
.field-i:focus-within{border-color:var(--accent); box-shadow:0 0 0 2px rgba(79,70,229,.14)}
.field-h{display:block; font-size:.68rem; color:var(--muted); margin-top:.25rem; line-height:1.35}
.grid2{display:grid; grid-template-columns:1fr 1fr; gap:0 .8rem}
@media (max-width:520px){ .grid2{grid-template-columns:1fr} }

.seg{display:flex; border:1px solid var(--line); background:#fff; border-radius:var(--radius-sm); overflow:hidden}
.seg button{flex:1; border:0; background:none; padding:.42rem .4rem; font-family:var(--sans); font-size:.66rem;
  letter-spacing:.04em; color:var(--muted); cursor:pointer; border-right:1px solid var(--line2)}
.seg button:last-child{border-right:0}
.seg button.on{background:var(--ink); color:#fff}

.toggle{display:flex; align-items:center; gap:.5rem; background:none; border:0; padding:.15rem 0; cursor:pointer;
  font-size:.82rem; color:var(--ink); font-family:var(--sans)}
.toggle .knob{width:32px; height:17px; border-radius:9px; background:var(--line); position:relative; transition:background .15s; flex:none}
.toggle .knob::after{content:""; position:absolute; top:2px; left:2px; width:13px; height:13px; border-radius:50%;
  background:#fff; transition:transform .15s}
.toggle.on .knob{background:var(--accent)}
.toggle.on .knob::after{transform:translateX(15px)}

.bar{height:6px; background:var(--line2); margin:.7rem 0 0; border:1px solid var(--line); border-radius:3px; overflow:hidden}
.bar-f{height:100%; background:var(--accent)}

.lastrow{display:flex; gap:.5rem; align-items:center; margin-bottom:.4rem}
.lastlabel{flex:1; min-width:0; border:1px solid transparent; background:none; padding:.4rem .35rem; font-size:.82rem;
  font-family:var(--sans); color:var(--ink); border-bottom-color:var(--line2)}
.lastlabel:focus{outline:none; border-color:var(--accent); background:#fff; border-radius:var(--radius-sm)}
.lastin{display:flex; align-items:center; border:1px solid var(--line); background:#fff; width:118px; flex:none; border-radius:var(--radius-sm)}
.lastin em{font-family:var(--sans); font-size:.75rem; color:var(--muted); font-style:normal; padding-left:.45rem}
.lastin input{width:100%; min-width:0; border:0; background:none; padding:.4rem .45rem; font-family:var(--sans);
  font-size:.82rem; text-align:right; font-feature-settings:var(--tnum)}
.lastin input:focus{outline:none}
.del{border:0; background:none; color:var(--muted); font-size:1.1rem; cursor:pointer; padding:0 .3rem; line-height:1}
.del:hover{color:var(--flag)}
.add{margin-top:.5rem; border:1px dashed var(--line); background:none; padding:.45rem .8rem; font-family:var(--sans);
  font-size:.66rem; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); cursor:pointer; width:100%; border-radius:var(--radius-sm)}
.add:hover{border-color:var(--accent); color:var(--accent)}

.ladder{margin:.3rem 0 .2rem}
.ladder svg{width:100%; height:auto; display:block}
.ladder .grid{stroke:var(--line2); stroke-width:1}
.ladder .axis{font-family:var(--sans); font-size:9px; fill:var(--muted); font-feature-settings:var(--tnum)}
.ladder .mark{stroke:var(--line); stroke-width:1; stroke-dasharray:2 3}
.ladder .marklabel{font-family:var(--sans); font-size:8px; fill:var(--muted); letter-spacing:.04em}
.ladder .curve{fill:none; stroke:var(--accent2); stroke-width:2.2; stroke-linejoin:round}
.ladder .you{stroke:var(--flag); stroke-width:1.5}
.ladder .youdot{fill:var(--flag)}
.ladder .youlabel{font-family:var(--sans); font-size:9px; fill:var(--flag); font-weight:600; font-feature-settings:var(--tnum)}

.ledger{font-family:var(--sans); font-size:.72rem}
.lh,.lr{display:grid; grid-template-columns:3.6rem repeat(4,1fr); gap:.4rem; padding:.24rem 0; align-items:baseline}
.lh{font-size:.58rem; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); border-bottom:1px solid var(--ink)}
.lh span:not(:first-child),.lr span:not(:first-child){text-align:right}
.lr{border-bottom:1px solid var(--line2)}
.lr.hi{background:#EEF4F7; margin:0 -.35rem; padding:.24rem .35rem}
.lm{color:var(--muted)}
.lm em{font-style:normal; opacity:.55}
.lr .strong{font-weight:650}

.slider{margin:.2rem 0 1rem}
.slider input[type=range]{width:100%; accent-color:var(--accent)}
.slider-v{font-family:var(--sans); font-size:.9rem; font-weight:600; margin-top:.35rem; letter-spacing:-.01em; font-feature-settings:var(--tnum)}

.table{font-family:var(--sans); font-size:.7rem; overflow-x:auto}
.th,.tr{display:grid; grid-template-columns:repeat(7,minmax(72px,1fr)); gap:.4rem; padding:.28rem 0}
.th{font-size:.55rem; letter-spacing:.09em; text-transform:uppercase; color:var(--muted); border-bottom:1px solid var(--ink)}
.th span,.tr span{text-align:right}
.th span:first-child,.tr span:first-child{text-align:left}
.tr{border-bottom:1px solid var(--line2)}
.tr.base{color:var(--muted)}

footer{max-width:960px; margin:0 auto; padding:.5rem 1rem; display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; flex-wrap:wrap}
footer p{font-size:.7rem; color:var(--muted); line-height:1.5; max-width:60ch; margin:0}
.reset{border:1px solid var(--line); background:none; padding:.4rem .7rem; font-family:var(--sans); font-size:.6rem;
  letter-spacing:.09em; text-transform:uppercase; color:var(--muted); cursor:pointer; white-space:nowrap; border-radius:var(--radius-sm)}
.reset:hover{border-color:var(--flag); color:var(--flag)}

@media (prefers-reduced-motion:reduce){ .app *{transition:none !important; animation:none !important} }

/* --- jaarschakelaar --- */
.hdr-right{display:flex; flex-direction:column; align-items:flex-end; gap:.45rem}
.yearsel{display:flex; border:1px solid var(--line); border-radius:var(--radius-sm); overflow:hidden}
.yearsel button{background:none; border:0; border-right:1px solid var(--line); color:var(--muted); font-family:var(--sans);
  font-size:.7rem; letter-spacing:.08em; padding:.3rem .6rem; cursor:pointer; font-feature-settings:var(--tnum)}
.yearsel button:last-child{border-right:0}
.yearsel button.on{background:var(--accent); color:#FFFFFF; font-weight:650}

/* --- waarschuwingsbalk (momenteel ongebruikt; geen enkele screen toont hem
   meer, maar het token en de kleuren blijven klaarstaan als de app ooit
   weer een banner nodig heeft) --- */
.warnbar{margin-top:.9rem; border-left:2px solid var(--warn); padding:.4rem .6rem; font-size:.72rem;
  line-height:1.45; color:#92400E; background:#FEF3E2}

/* --- gekoppelde sliders --- */
.lslider{padding:.6rem .7rem; border:1px solid var(--line2); margin-bottom:.5rem; background:#fff; border-radius:var(--radius-sm)}
.lslider.on{border-color:var(--accent); box-shadow:inset 2px 0 0 var(--accent)}
.lslider-h{display:flex; justify-content:space-between; align-items:baseline; gap:1rem}
.lslider-l{font-family:var(--mono); font-size:.62rem; letter-spacing:.1em; text-transform:uppercase; color:var(--muted)}
.lslider-l em{font-style:normal; margin-left:.45rem; color:var(--accent); font-size:.58rem; letter-spacing:.12em}
.lslider-v{font-family:var(--sans); font-feature-settings:var(--tnum); font-size:.95rem; font-weight:650}
.lslider input[type=range]{width:100%; margin:.45rem 0 0; accent-color:var(--accent)}
.lslider-hint{display:block; font-size:.68rem; color:var(--muted); margin-top:.3rem; line-height:1.35}

/* --- vaste lasten: gedeeld vs persoonlijk --- */
.lastgroup{margin-bottom:1rem}
.lastgroup-h{display:flex; justify-content:space-between; align-items:baseline; padding:.3rem 0 .45rem;
  border-bottom:1px solid var(--ink); margin-bottom:.55rem; font-family:var(--sans); font-size:.62rem;
  letter-spacing:.12em; text-transform:uppercase; color:var(--ink)}
.lastempty{font-size:.72rem; color:var(--muted); margin:.2rem 0 .5rem; font-style:italic}
.sharebtn{flex:none; border:1px solid var(--line); background:#fff; font-family:var(--sans); font-size:.58rem;
  letter-spacing:.09em; text-transform:uppercase; color:var(--muted); padding:.32rem .45rem; cursor:pointer; width:74px; border-radius:var(--radius-sm)}
.sharebtn.on{background:var(--accent); border-color:var(--accent); color:#fff}

/* --- spaarpotjes --- */
.pot-h{display:grid; grid-template-columns:1fr 118px 118px 26px; gap:.5rem; font-family:var(--sans); font-size:.58rem;
  letter-spacing:.11em; text-transform:uppercase; color:var(--muted); padding-bottom:.35rem; border-bottom:1px solid var(--line)}
.potrow{display:grid; grid-template-columns:1fr 118px 118px 26px; gap:.5rem; align-items:center; margin-top:.4rem}
.potbar{grid-column:1/-1; height:4px; background:var(--line2); border:1px solid var(--line); border-radius:2px; overflow:hidden}
.potbar-f{height:100%; background:var(--good)}

/* --- parameters: arbeidskortingschijven --- */
.akrow{display:grid; grid-template-columns:1fr 118px 118px; gap:.5rem; align-items:center; margin-top:.4rem}
.akl{font-family:var(--sans); font-size:.74rem; color:var(--muted); font-feature-settings:var(--tnum)}

@media (max-width:620px){
  .pot-h,.potrow{grid-template-columns:1fr 92px 92px 24px}
  .akrow{grid-template-columns:1fr 92px 92px}
  .sharebtn{width:62px}
}

/* --- leningdelen --- */
.deel{border:1px solid var(--line); background:#fff; padding:.8rem .85rem 1rem; margin-bottom:.9rem; border-radius:var(--radius-sm)}
.deel-h{display:flex; align-items:center; gap:.5rem; padding-bottom:.6rem; margin-bottom:.7rem;
  border-bottom:1px solid var(--ink)}
.deel-h .lastlabel{flex:1; font-weight:600}
.deel-sum{flex:none; color:var(--muted); font-size:.78rem; font-family:var(--sans); font-feature-settings:var(--tnum)}
.deel-out{margin-top:.6rem; padding-top:.2rem; border-top:1px solid var(--line2)}
`;
