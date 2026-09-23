export const eur = (n, d = 0) =>
  (n < 0 ? "−" : "") +
  "€ " +
  Math.abs(n).toLocaleString("nl-NL", { minimumFractionDigits: d, maximumFractionDigits: d });

export const pct = (n, d = 1) =>
  (n * 100).toLocaleString("nl-NL", { minimumFractionDigits: d, maximumFractionDigits: d }) + "%";

export const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
