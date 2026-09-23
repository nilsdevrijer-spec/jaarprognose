import React from "react";

export const Num = ({ children, tone }) => (
  <span className={"num" + (tone ? " t-" + tone : "")}>{children}</span>
);

export function Field({ label, value, onChange, suffix, prefix, step = 1, hint, width }) {
  return (
    <label className="field" style={width ? { maxWidth: width } : undefined}>
      <span className="field-l">{label}</span>
      <span className="field-i">
        {prefix && <em>{prefix}</em>}
        <input
          type="number"
          value={value}
          step={step}
          onChange={(e) => onChange(e.target.value === "" ? 0 : parseFloat(e.target.value))}
          onFocus={(e) => e.target.select()}
        />
        {suffix && <em>{suffix}</em>}
      </span>
      {hint && <span className="field-h">{hint}</span>}
    </label>
  );
}

export function Choice({ label, value, onChange, options }) {
  return (
    <div className="field">
      <span className="field-l">{label}</span>
      <div className="seg">
        {options.map((o) => (
          <button key={o.v} className={value === o.v ? "on" : ""} onClick={() => onChange(o.v)}>
            {o.l}
          </button>
        ))}
      </div>
    </div>
  );
}

export const Toggle = ({ label, value, onChange, hint }) => (
  <div className="field">
    <button className={"toggle" + (value ? " on" : "")} onClick={() => onChange(!value)}>
      <span className="knob" />
      <span>{label}</span>
    </button>
    {hint && <span className="field-h">{hint}</span>}
  </div>
);

/* Slider die weet of hij zelf aan het stuur zit. De actieve slider is de
   invoer; de andere twee tonen wat daaruit volgt. */
export function LinkSlider({ label, value, display, min, max, step, active, onChange, hint }) {
  return (
    <div className={"lslider" + (active ? " on" : "")}>
      <div className="lslider-h">
        <span className="lslider-l">
          {label}
          {active && <em>stuurt</em>}
        </span>
        <span className="lslider-v">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Number.isFinite(value) ? value : max}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      {hint && <span className="lslider-hint">{hint}</span>}
    </div>
  );
}

export const Line = ({ k, v, tone, strong, indent, note }) => (
  <div className={"line" + (strong ? " strong" : "") + (indent ? " indent" : "")}>
    <span className="line-k">
      {k}
      {note && <em className="line-n">{note}</em>}
    </span>
    <span className="line-v">
      <Num tone={tone}>{v}</Num>
    </span>
  </div>
);

export const Panel = ({ title, kicker, children, wide }) => (
  <section className={"panel" + (wide ? " wide" : "")}>
    {kicker && <div className="kicker">{kicker}</div>}
    {title && <h2>{title}</h2>}
    {children}
  </section>
);

export const Note = ({ children, tone }) => <p className={"note" + (tone ? " n-" + tone : "")}>{children}</p>;

